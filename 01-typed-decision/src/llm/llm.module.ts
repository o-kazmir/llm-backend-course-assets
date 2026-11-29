import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { LlmService } from './llm.service.js';
import { OPENAI } from './llm.tokens.js';

@Global()
@Module({
  providers: [
    {
      provide: OPENAI,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new OpenAI({
          apiKey: config.getOrThrow('OPENAI_API_KEY'),
          // Без явного таймауту SDK чекає до 10 хвилин
          timeout: 30_000,
          maxRetries: 2,
        }),
    },
    LlmService,
  ],
  exports: [OPENAI, LlmService],
})
export class LlmModule {}
