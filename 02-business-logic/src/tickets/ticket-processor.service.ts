import { Injectable } from '@nestjs/common';
import { ActionExecutor } from '../actions/action-executor.service.js';
import { LlmService } from '../llm/llm.service.js';
import { decideAction } from '../policy/decide-action.js';
import { sendToOperator, type Action } from '../policy/action.js';
import { decideTicketPrompt } from '../prompts/decide-ticket.prompt.js';
import { DecisionService, type DecisionResult } from './decision.service.js';
import { TicketsService } from './tickets.service.js';

/** Конвеєр одного звернення: розбір → правила → дія. */
@Injectable()
export class TicketProcessor {
  constructor(
    private readonly tickets: TicketsService,
    private readonly decisions: DecisionService,
    private readonly executor: ActionExecutor,
    private readonly llm: LlmService,
  ) {}

  async process(ticketId: string) {
    const ticket = await this.tickets.get(ticketId);
    try {
      const result = await this.decisions.decide(
        ticket.message,
        ticket.customerEmail,
      );
      const action = chooseAction(result);
      await this.record(ticket.id, result, action);
      await this.executor.execute(ticket, action);
    } catch (error) {
      // Мережа, ліміти, збій провайдера: звернення не втрачаємо, його можна обробити ще раз
      await this.tickets.moveTo(ticket, 'FAILED');
      throw error;
    }
    return this.tickets.get(ticketId);
  }

  /** Журнал: що відповіла модель, що вирішили правила і чому. */
  private record(ticketId: string, result: DecisionResult, action: Action) {
    return this.tickets.recordDecision({
      ticketId,
      source: 'MODEL',
      model: this.llm.model,
      prompt: `${decideTicketPrompt.name}@v${decideTicketPrompt.version}`,
      output: result.decision ?? undefined,
      outcome: result.outcome,
      reasons: result.outcome === 'needs_review' ? result.reasons : [],
      action,
    });
  }
}

function chooseAction(result: DecisionResult): Action {
  if (result.outcome === 'needs_review') {
    return sendToOperator(result.reasons.join('; '));
  }
  return decideAction(result.decision, result.order);
}
