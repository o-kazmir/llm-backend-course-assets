import { Injectable, Logger } from '@nestjs/common';
import type OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import type { Ticket } from '../generated/prisma/client.js';
import { LlmService } from '../llm/llm.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { operatorBriefPrompt } from '../prompts/operator-brief.prompt.js';
import { BRIEF_TOOLS, BriefTools } from './brief-tools.js';
import { OperatorBrief } from './operator-brief.schema.js';

const MAX_STEPS = 5;

/** Агент, який збирає факти для оператора. Лише читає і нічого не вирішує. */
@Injectable()
export class BriefAgent {
  private readonly logger = new Logger(BriefAgent.name);

  constructor(
    private readonly llm: LlmService,
    private readonly orders: OrdersService,
  ) {}

  /** Довідка або null: без неї оператор просто розбереться сам. */
  async prepare(ticket: Ticket, reason: string): Promise<OperatorBrief | null> {
    try {
      return await this.runLoop(ticket, reason);
    } catch (error) {
      this.logger.warn(`Довідку не підготовлено: ${(error as Error).message}`);
      return null;
    }
  }

  private async runLoop(
    ticket: Ticket,
    reason: string,
  ): Promise<OperatorBrief | null> {
    const tools = new BriefTools(this.orders, ticket.customerEmail);
    const input: OpenAI.Responses.ResponseInputItem[] = [
      {
        role: 'user',
        content: operatorBriefPrompt.render({
          message: ticket.message,
          reason,
        }),
      },
    ];

    for (let step = 0; step < MAX_STEPS; step++) {
      const response = await this.llm.openai.responses.create({
        model: this.llm.model,
        instructions: operatorBriefPrompt.instructions,
        input,
        tools: BRIEF_TOOLS,
        text: { format: zodTextFormat(OperatorBrief, 'operator_brief') },
        max_output_tokens: 2_000,
      });
      this.llm.logUsage(operatorBriefPrompt, response);

      const calls = response.output.filter(
        (item) => item.type === 'function_call',
      );
      // Інструменти більше не потрібні: це фінальна довідка у форматі схеми
      if (calls.length === 0) {
        return OperatorBrief.parse(JSON.parse(response.output_text));
      }

      // Повертаємо моделі все, що вона згенерувала, і результати інструментів
      input.push(...(response.output as OpenAI.Responses.ResponseInputItem[]));
      for (const call of calls) {
        const result = await tools.run(call.name, call.arguments);
        this.logger.log(`${call.name}(${call.arguments})`);
        input.push({
          type: 'function_call_output',
          call_id: call.call_id,
          output: JSON.stringify(result),
        });
      }
    }
    return null;
  }
}
