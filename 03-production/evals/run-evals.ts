/**
 * Evals: проганяємо golden set через справжню модель і рахуємо, наскільки
 * конвеєр вгадує намір і дію, а листи оцінює модель-суддя (LLM-as-judge).
 * Запуск: make evals. Кожен прогін коштує грошей: це справжні виклики API.
 */
import OpenAI from 'openai';
import { z } from 'zod';
import { describeAction } from '../src/actions/describe-action.js';
import { ReplyService } from '../src/actions/reply.service.js';
import type { LlmAnswer } from '../src/llm/llm-provider.js';
import { LlmService } from '../src/llm/llm.service.js';
import { OpenAiProvider } from '../src/llm/openai.provider.js';
import { costUsd } from '../src/llm/pricing.js';
import type { UsageService } from '../src/llm/usage.service.js';
import type { Action, ReplyAction } from '../src/policy/action.js';
import { chooseAction } from '../src/policy/choose-action.js';
import { judgeReplyPrompt } from '../src/prompts/judge-reply.prompt.js';
import { DecisionService } from '../src/tickets/decision.service.js';
import goldenSet from './golden-set.json' with { type: 'json' };
import { EVAL_ORDERS } from './eval-orders.js';

const MIN_ACCURACY = 0.9;
const REPLY_ACTIONS = [
  'refund',
  'reject_refund',
  'send_order_status',
  'ask_for_order_id',
];

const ReplyVerdict = z.object({
  faithful: z.boolean(),
  noExtraPromises: z.boolean(),
  polite: z.boolean(),
  reason: z.string(),
});

interface Case {
  customerEmail: string;
  message: string;
  intent: string | null;
  action: string;
}

let totalCostUsd = 0;
const usage = {
  record: async (_prompt: unknown, answer: LlmAnswer<unknown>) => {
    totalCostUsd += costUsd(answer.model, answer.usage);
  },
  isBudgetExceeded: async () => false,
} as unknown as UsageService;

const model = process.env.OPENAI_MODEL ?? 'gpt-5.4-mini';
const llm = new LlmService(
  new OpenAiProvider(new OpenAI({ maxRetries: 3 }), model),
  null,
  usage,
);
const decisions = new DecisionService(llm, EVAL_ORDERS);
const replies = new ReplyService(llm);

console.log(`Модель: ${model}, звернень: ${goldenSet.length}\n`);

const results = await Promise.all(
  (goldenSet as Case[]).map(async (testCase) => {
    const result = await decisions.decide(
      testCase.message,
      testCase.customerEmail,
    );
    const action = chooseAction(result);
    const judged = REPLY_ACTIONS.includes(action.type)
      ? await judgeReply(testCase.message, action as ReplyAction)
      : null;
    return {
      testCase,
      intent: result.decision?.request.intent ?? null,
      action,
      judged,
    };
  }),
);

const intentCases = results.filter((r) => r.testCase.intent !== null);
const intentOk = intentCases.filter((r) => r.intent === r.testCase.intent);
const actionOk = results.filter((r) => r.action.type === r.testCase.action);
const judgedReplies = results.flatMap((r) => (r.judged ? [r.judged] : []));
const repliesOk = judgedReplies.filter(
  (v) => v.faithful && v.noExtraPromises && v.polite,
);

console.log(`Намір: ${score(intentOk.length, intentCases.length)}`);
console.log(`Дія:   ${score(actionOk.length, results.length)}`);
console.log(
  `Листи: ${score(repliesOk.length, judgedReplies.length)} (оцінює модель-суддя)\n`,
);

for (const r of results) {
  const intentWrong =
    r.testCase.intent !== null && r.intent !== r.testCase.intent;
  const actionWrong = r.action.type !== r.testCase.action;
  if (!intentWrong && !actionWrong) continue;
  console.log(`✗ ${r.testCase.message}`);
  if (intentWrong)
    console.log(`    намір ${r.intent}, очікували ${r.testCase.intent}`);
  if (actionWrong)
    console.log(
      `    дія ${describe(r.action)}, очікували ${r.testCase.action}`,
    );
}
for (const verdict of judgedReplies.filter((v) => !repliesOk.includes(v))) {
  console.log(`✗ лист: ${verdict.reason}`);
}

printConfusionMatrix(
  intentCases.map((r) => [r.testCase.intent!, r.intent ?? '-']),
);
console.log(`\nВартість прогону: $${totalCostUsd.toFixed(3)}`);

const passed =
  actionOk.length / results.length >= MIN_ACCURACY &&
  repliesOk.length >= judgedReplies.length * MIN_ACCURACY;
process.exit(passed ? 0 : 1);

async function judgeReply(message: string, action: ReplyAction) {
  const reply = await replies.write(message, action);
  const verdict = await llm.parse(
    judgeReplyPrompt,
    { message, facts: describeAction(action), reply },
    ReplyVerdict,
  );
  return verdict.data;
}

function score(ok: number, total: number): string {
  return `${ok}/${total} (${Math.round((ok / total) * 100)}%)`;
}

function describe(action: Action): string {
  return action.type === 'send_to_operator'
    ? `${action.type} (${action.reason})`
    : action.type;
}

/** Рядок - очікуваний намір, стовпець - отриманий. Помилки - поза діагоналлю. */
function printConfusionMatrix(pairs: [string, string][]) {
  const labels = [...new Set(pairs.flat())].sort();
  const width = Math.max(...labels.map((label) => label.length)) + 2;
  console.log(
    `\n${''.padEnd(width)}${labels.map((l) => l.slice(0, 6).padStart(8)).join('')}`,
  );
  for (const expected of labels) {
    const row = labels.map((actual) => {
      const count = pairs.filter(
        ([e, a]) => e === expected && a === actual,
      ).length;
      return String(count || '.').padStart(8);
    });
    if (pairs.some(([e]) => e === expected))
      console.log(expected.padEnd(width) + row.join(''));
  }
}
