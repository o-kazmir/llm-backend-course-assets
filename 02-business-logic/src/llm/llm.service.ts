import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import type { z } from 'zod';
import type { Prompt } from '../prompts/prompt.js';
import { ModelOutputError } from './model-output.error.js';
import { OPENAI } from './llm.tokens.js';

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  readonly model: string;

  constructor(
    @Inject(OPENAI) readonly openai: OpenAI,
    config: ConfigService,
  ) {
    this.model = config.get('OPENAI_MODEL', 'gpt-5.4-mini');
  }

  /** Звичайна текстова відповідь за промптом. */
  async generate<TInput>(prompt: Prompt<TInput>, input: TInput) {
    const response = await this.openai.responses.create({
      model: this.model,
      instructions: prompt.instructions,
      input: prompt.render(input),
      max_output_tokens: 2_000,
    });
    this.logUsage(prompt, response);
    return response.output_text;
  }

  /** Відповідь у вигляді JSON, перевіреного схемою Zod. */
  async parse<TInput, TOutput>(
    prompt: Prompt<TInput>,
    input: TInput,
    schema: z.ZodType<TOutput>,
  ): Promise<TOutput> {
    const response = await this.openai.responses.parse({
      model: this.model,
      instructions: prompt.instructions,
      input: prompt.render(input),
      text: { format: zodTextFormat(schema, 'answer') },
      max_output_tokens: 2_000,
    });
    this.logUsage(prompt, response);

    // Відповідь обрізана лімітом токенів: JSON неповний
    if (response.status === 'incomplete') {
      throw new ModelOutputError(
        `відповідь обрізана (${response.incomplete_details?.reason})`,
      );
    }
    const refusal = findRefusal(response);
    if (refusal) throw new ModelOutputError(`модель відмовилась: ${refusal}`);

    // output_parsed уже пройшов перевірку схемою Zod
    return response.output_parsed!;
  }

  /** Пишемо в лог, який промпт якої версії скільки токенів спалив. */
  logUsage(prompt: Prompt<never>, response: OpenAI.Responses.Response) {
    const usage = response.usage;
    this.logger.log(
      `${prompt.name}@v${prompt.version} model=${response.model} ` +
        `in=${usage?.input_tokens} out=${usage?.output_tokens} ` +
        `reasoning=${usage?.output_tokens_details.reasoning_tokens}`,
    );
  }
}

/** Текст відмови, якщо модель відмовилась відповідати (наприклад, через політику безпеки). */
function findRefusal(response: OpenAI.Responses.Response): string | null {
  for (const item of response.output) {
    if (item.type !== 'message') continue;
    for (const part of item.content) {
      if (part.type === 'refusal') return part.refusal;
    }
  }
  return null;
}
