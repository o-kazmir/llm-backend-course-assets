import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import type { Prompt } from '../prompts/prompt.js';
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
