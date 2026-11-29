import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { z } from 'zod';
import type { Prompt } from '../prompts/prompt.js';
import type { LlmAnswer, LlmProvider, LlmUsage } from './llm-provider.js';
import { ModelOutputError } from './model-output.error.js';

export class AnthropicProvider implements LlmProvider {
  constructor(
    private readonly client: Anthropic,
    private readonly model: string,
  ) {}

  async generate<TInput>(
    prompt: Prompt<TInput>,
    input: TInput,
  ): Promise<LlmAnswer<string>> {
    const message = await this.client.messages.create({
      model: this.model,
      max_tokens: 4_000,
      system: prompt.instructions,
      messages: [{ role: 'user', content: prompt.render(input) }],
      // Для простих задач модель не має довго думати
      output_config: { effort: 'low' },
    });
    checkStopReason(message);

    const text = message.content
      .flatMap((block) => (block.type === 'text' ? [block.text] : []))
      .join('');
    return { data: text, model: message.model, usage: anthropicUsage(message) };
  }

  async parse<TInput, TOutput>(
    prompt: Prompt<TInput>,
    input: TInput,
    schema: z.ZodType<TOutput>,
  ): Promise<LlmAnswer<TOutput>> {
    const message = await this.client.messages.parse({
      model: this.model,
      max_tokens: 4_000,
      system: prompt.instructions,
      messages: [{ role: 'user', content: prompt.render(input) }],
      output_config: { effort: 'low', format: zodOutputFormat(schema) },
    });
    checkStopReason(message);
    if (!message.parsed_output) {
      throw new ModelOutputError('відповідь не відповідає схемі');
    }
    return {
      data: message.parsed_output,
      model: message.model,
      usage: anthropicUsage(message),
    };
  }
}

/** Ті самі помилки змісту, що й у OpenAI: обрізана відповідь або відмова. */
function checkStopReason(message: Anthropic.Message): void {
  if (message.stop_reason === 'max_tokens') {
    throw new ModelOutputError('відповідь обрізана (max_tokens)');
  }
  if (message.stop_reason === 'refusal') {
    throw new ModelOutputError('модель відмовилась відповідати');
  }
}

function anthropicUsage(message: Anthropic.Message): LlmUsage {
  const cached = message.usage.cache_read_input_tokens ?? 0;
  const cacheWrite = message.usage.cache_creation_input_tokens ?? 0;
  return {
    // В Anthropic input_tokens не включає токени з кешу, тому складаємо
    inputTokens: message.usage.input_tokens + cached + cacheWrite,
    cachedTokens: cached,
    outputTokens: message.usage.output_tokens,
  };
}
