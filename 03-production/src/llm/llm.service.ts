import { Inject, Injectable, Logger } from '@nestjs/common';
import type { z } from 'zod';
import type { Prompt } from '../prompts/prompt.js';
import {
  FALLBACK_LLM,
  PRIMARY_LLM,
  type LlmAnswer,
  type LlmProvider,
} from './llm-provider.js';
import { isProviderUnavailable } from './provider-errors.js';
import { UsageService } from './usage.service.js';

/** Основний провайдер, запасний на випадок його недоступності, і облік кожного виклику. */
@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);

  constructor(
    @Inject(PRIMARY_LLM) private readonly primary: LlmProvider,
    @Inject(FALLBACK_LLM) private readonly fallback: LlmProvider | null,
    private readonly usage: UsageService,
  ) {}

  async generate<TInput>(
    prompt: Prompt<TInput>,
    input: TInput,
  ): Promise<LlmAnswer<string>> {
    const answer = await this.withFallback((provider) =>
      provider.generate(prompt, input),
    );
    await this.usage.record(prompt, answer);
    return answer;
  }

  async parse<TInput, TOutput>(
    prompt: Prompt<TInput>,
    input: TInput,
    schema: z.ZodType<TOutput>,
  ): Promise<LlmAnswer<TOutput>> {
    const answer = await this.withFallback((provider) =>
      provider.parse(prompt, input, schema),
    );
    await this.usage.record(prompt, answer);
    return answer;
  }

  /** Запасний провайдер - лише коли основний не відповів. Помилки змісту летять далі. */
  private async withFallback<T>(
    call: (provider: LlmProvider) => Promise<T>,
  ): Promise<T> {
    try {
      return await call(this.primary);
    } catch (error) {
      if (!this.fallback || !isProviderUnavailable(error)) throw error;
      this.logger.warn(
        `Основний провайдер недоступний (${(error as Error).message}), відповідає запасний`,
      );
      return call(this.fallback);
    }
  }
}
