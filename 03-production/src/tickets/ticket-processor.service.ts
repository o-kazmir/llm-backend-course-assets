import { Injectable } from '@nestjs/common';
import { ActionExecutor } from '../actions/action-executor.service.js';
import type { Ticket } from '../generated/prisma/client.js';
import { UsageService } from '../llm/usage.service.js';
import { sendToOperator, type Action } from '../policy/action.js';
import { chooseAction } from '../policy/choose-action.js';
import { decideTicketPrompt } from '../prompts/decide-ticket.prompt.js';
import { DecisionService, type DecisionResult } from './decision.service.js';
import { TicketsService } from './tickets.service.js';

/** Конвеєр одного звернення: розбір → правила → дія. Запускає воркер черги. */
@Injectable()
export class TicketProcessor {
  constructor(
    private readonly tickets: TicketsService,
    private readonly decisions: DecisionService,
    private readonly executor: ActionExecutor,
    private readonly usage: UsageService,
  ) {}

  async process(ticketId: string) {
    const ticket = await this.tickets.get(ticketId);
    // Черга може доставити задачу ще раз, коли звернення вже оброблено
    if (ticket.status !== 'NEW') return ticket;

    // Рішення ухвалюємо один раз: після збою беремо записане, а не питаємо модель знову
    const action =
      (await this.tickets.findRecordedAction(ticket.id)) ??
      (await this.decide(ticket));
    await this.executor.execute(ticket, action);
    return this.tickets.get(ticketId);
  }

  private async decide(ticket: Ticket): Promise<Action> {
    if (await this.usage.isBudgetExceeded()) {
      const action = sendToOperator('денний бюджет на LLM вичерпано');
      await this.tickets.recordDecision({
        ticketId: ticket.id,
        source: 'SYSTEM',
        outcome: 'skipped',
        reasons: ['budget_exceeded'],
        action,
      });
      return action;
    }

    const result = await this.decisions.decide(
      ticket.message,
      ticket.customerEmail,
    );
    const action = chooseAction(result);
    await this.record(ticket.id, result, action);
    return action;
  }

  /** Журнал: що відповіла модель, яка саме, що вирішили правила і чому. */
  private record(ticketId: string, result: DecisionResult, action: Action) {
    return this.tickets.recordDecision({
      ticketId,
      source: 'MODEL',
      model: result.model,
      prompt: `${decideTicketPrompt.name}@v${decideTicketPrompt.version}`,
      output: result.decision ?? undefined,
      outcome: result.outcome,
      reasons: result.outcome === 'needs_review' ? result.reasons : [],
      action,
    });
  }
}
