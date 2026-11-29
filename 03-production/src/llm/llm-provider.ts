import type { z } from 'zod';
import type { Prompt } from '../prompts/prompt.js';

export interface LlmUsage {
  inputTokens: number;
  /** Скільки вхідних токенів узято з кешу провайдера: вони в рази дешевші. */
  cachedTokens: number;
  outputTokens: number;
}

/** Відповідь моделі разом з тим, яка модель відповіла і скільки токенів це коштувало. */
export interface LlmAnswer<T> {
  data: T;
  model: string;
  usage: LlmUsage;
}

/** Один провайдер LLM. Код вище не знає, OpenAI це чи Anthropic. */
export interface LlmProvider {
  generate<TInput>(
    prompt: Prompt<TInput>,
    input: TInput,
  ): Promise<LlmAnswer<string>>;
  parse<TInput, TOutput>(
    prompt: Prompt<TInput>,
    input: TInput,
    schema: z.ZodType<TOutput>,
  ): Promise<LlmAnswer<TOutput>>;
}

export const PRIMARY_LLM = Symbol('PRIMARY_LLM');
export const FALLBACK_LLM = Symbol('FALLBACK_LLM');
