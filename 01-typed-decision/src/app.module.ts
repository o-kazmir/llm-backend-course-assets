import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LlmModule } from './llm/llm.module.js';
import { TicketsModule } from './tickets/tickets.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), LlmModule, TicketsModule],
})
export class AppModule {}
