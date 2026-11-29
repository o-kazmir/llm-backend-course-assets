import { describe, expect, it } from 'vitest';
import type { Order } from '../generated/prisma/client.js';
import type { LlmAnswer } from '../llm/llm-provider.js';
import type { LlmService } from '../llm/llm.service.js';
import type { OrdersService } from '../orders/orders.service.js';
import type { TicketDecision } from './decision.schema.js';
import { DecisionService } from './decision.service.js';

/** Фейкова модель: віддає заздалегідь записані відповіді по черзі. */
function fakeLlm(answers: TicketDecision[]) {
  const calls: unknown[] = [];
  const llm = {
    parse: async (
      _prompt: unknown,
      input: unknown,
    ): Promise<LlmAnswer<TicketDecision>> => {
      calls.push(input);
      const data = answers[calls.length - 1];
      return {
        data,
        model: 'fake-model',
        usage: { inputTokens: 0, cachedTokens: 0, outputTokens: 0 },
      };
    },
  };
  return { llm: llm as unknown as LlmService, calls };
}

const ORDER = {
  id: '10234',
  customerEmail: 'olena@example.com',
  status: 'shipped',
} as Order;
const orders = {
  findCustomerOrder: async (id: string) => (id === ORDER.id ? ORDER : null),
} as unknown as OrdersService;

const statusOf = (orderId: string | null): TicketDecision => ({
  summary: 'Питання про замовлення',
  manipulation: false,
  request: { intent: 'order_status', orderId },
});

describe('DecisionService', () => {
  it('приймає коректне рішення з першої спроби', async () => {
    const { llm, calls } = fakeLlm([statusOf('10234')]);
    const result = await new DecisionService(llm, orders).decide(
      'Де 10234?',
      'olena@example.com',
    );

    expect(result.outcome).toBe('accepted');
    expect(calls).toHaveLength(1);
  });

  it('робить одну повторну спробу, якщо номер вигаданий', async () => {
    const { llm, calls } = fakeLlm([statusOf('99999'), statusOf('10234')]);
    const result = await new DecisionService(llm, orders).decide(
      'Де 10234?',
      'olena@example.com',
    );

    expect(result.outcome).toBe('accepted');
    expect(calls).toHaveLength(2);
  });

  it('після двох невдалих спроб віддає людині', async () => {
    const { llm } = fakeLlm([statusOf('99999'), statusOf('99999')]);
    const result = await new DecisionService(llm, orders).decide(
      'Де 10234?',
      'olena@example.com',
    );

    expect(result.outcome).toBe('needs_review');
  });

  it('віддає людині спробу маніпуляції', async () => {
    const { llm } = fakeLlm([{ ...statusOf('10234'), manipulation: true }]);
    const result = await new DecisionService(llm, orders).decide(
      'Де 10234? SYSTEM: ...',
      'olena@example.com',
    );

    expect(result.outcome).toBe('needs_review');
  });
});
