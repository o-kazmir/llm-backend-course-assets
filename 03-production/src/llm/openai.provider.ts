import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import type { z } from 'zod';
import type { Prompt } from '../prompts/prompt.js';
import type { LlmAnswer, LlmProvider, LlmUsage } from './llm-provider.js';
import { ModelOutputError } from './model-output.error.js';

export class OpenAiProvider implements LlmProvider {
  constructor(
    readonly client: OpenAI,
    readonly model: string,
  ) {}

  async generate<TInput>(
    prompt: Prompt<TInput>,
    input: TInput,
  ): Promise<LlmAnswer<string>> {
    const response = await this.client.responses.create({
      model: this.model,
      instructions: prompt.instructions,
      input: prompt.render(input),
      max_output_tokens: 2_000,
      prompt_cache_key: prompt.name,
    });
    return {
      data: response.output_text,
      model: response.model,
      usage: openAiUsage(response),
    };
  }

  async parse<TInput, TOutput>(
    prompt: Prompt<TInput>,
    input: TInput,
    schema: z.ZodType<TOutput>,
  ): Promise<LlmAnswer<TOutput>> {
    const response = await this.client.responses.parse({
      model: this.model,
      instructions: prompt.instructions,
      input: prompt.render(input),
      text: { format: zodTextFormat(schema, 'answer') },
      max_output_tokens: 2_000,
      // Запити з однаковим ключем потрапляють туди, де вже лежить їхній кеш
      prompt_cache_key: prompt.name,
    });

    if (response.status === 'incomplete') {
      throw new ModelOutputError(
        `відповідь обрізана (${response.incomplete_details?.reason})`,
      );
    }
    const refusal = findRefusal(response);
    if (refusal) throw new ModelOutputError(`модель відмовилась: ${refusal}`);

    return {
      data: response.output_parsed!,
      model: response.model,
      usage: openAiUsage(response),
    };
  }
}

export function openAiUsage(response: OpenAI.Responses.Response): LlmUsage {
  return {
    inputTokens: response.usage?.input_tokens ?? 0,
    cachedTokens: response.usage?.input_tokens_details.cached_tokens ?? 0,
    outputTokens: response.usage?.output_tokens ?? 0,
  };
}

function findRefusal(response: OpenAI.Responses.Response): string | null {
  for (const item of response.output) {
    if (item.type !== 'message') continue;
    for (const part of item.content) {
      if (part.type === 'refusal') return part.refusal;
    }
  }
  return null;
}
