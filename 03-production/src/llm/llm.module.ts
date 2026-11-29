import Anthropic from '@anthropic-ai/sdk';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { AnthropicProvider } from './anthropic.provider.js';
import { FALLBACK_LLM, PRIMARY_LLM } from './llm-provider.js';
import { LlmService } from './llm.service.js';
import { OpenAiProvider } from './openai.provider.js';
import { UsageService } from './usage.service.js';

@Global()
@Module({
  providers: [
    {
      provide: PRIMARY_LLM,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new OpenAiProvider(
          new OpenAI({
            apiKey: config.getOrThrow('OPENAI_API_KEY'),
            timeout: 30_000,
            maxRetries: 2,
          }),
          config.get('OPENAI_MODEL', 'gpt-5.4-mini'),
        ),
    },
    {
      provide: FALLBACK_LLM,
      inject: [ConfigService],
      // Без ключа Anthropic працюємо без запасного провайдера
      useFactory: (config: ConfigService) => {
        const apiKey = config.get<string>('ANTHROPIC_API_KEY');
        if (!apiKey) return null;
        return new AnthropicProvider(
          new Anthropic({ apiKey, timeout: 30_000, maxRetries: 2 }),
          config.get('ANTHROPIC_MODEL', 'claude-opus-5-5'),
        );
      },
    },
    LlmService,
    UsageService,
  ],
  exports: [PRIMARY_LLM, LlmService, UsageService],
})
export class LlmModule {}
