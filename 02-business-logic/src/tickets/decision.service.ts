import { Injectable, Logger } from '@nestjs/common';
import { LlmService } from '../llm/llm.service.js';
import { ModelOutputError } from '../llm/model-output.error.js';
import type { Order } from '../generated/prisma/client.js';
import { OrdersService } from '../orders/orders.service.js';
import { decideTicketPrompt } from '../prompts/decide-ticket.prompt.js';
import { findDoubts } from './decision-doubts.js';
import { findProblems } from './decision-problems.js';
import { orderIdOf, TicketDecision } from './decision.schema.js';

export type DecisionResult =
  | { outcome: 'accepted'; decision: TicketDecision; order: Order | null }
  | {
      outcome: 'needs_review';
      decision: TicketDecision | null;
      reasons: string[];
    };

@Injectable()
export class DecisionService {
  private readonly logger = new Logger(DecisionService.name);

  constructor(
    private readonly llm: LlmService,
    private readonly orders: OrdersService,
  ) {}

  async decide(
    message: string,
    customerEmail: string,
  ): Promise<DecisionResult> {
    try {
      return await this.decideWithRetry(message, customerEmail);
    } catch (error) {
      // Обрізана відповідь або відмова: віддаємо людині.
      // Помилки мережі, 429 і 5xx летять далі: це не проблема змісту.
      if (error instanceof ModelOutputError) {
        return needsReview(null, [error.message]);
      }
      throw error;
    }
  }

  private async decideWithRetry(
    message: string,
    customerEmail: string,
  ): Promise<DecisionResult> {
    const first = await this.ask(message);
    const problems = findProblems(first, message);
    if (problems.length === 0) {
      return this.checkDoubts(first, message, customerEmail);
    }

    // Одна повторна спроба: показуємо моделі її відповідь і помилки в ній
    this.logger.warn(`Повторна спроба: ${problems.join('; ')}`);
    const second = await this.ask(message, {
      answer: JSON.stringify(first),
      problems,
    });
    const problemsAgain = findProblems(second, message);
    if (problemsAgain.length > 0) return needsReview(second, problemsAgain);

    return this.checkDoubts(second, message, customerEmail);
  }

  private ask(
    message: string,
    retry?: { answer: string; problems: string[] },
  ): Promise<TicketDecision> {
    return this.llm.parse(
      decideTicketPrompt,
      { message, retry },
      TicketDecision,
    );
  }

  /** Помилок немає, але чи можна рішенню довіряти? */
  private async checkDoubts(
    decision: TicketDecision,
    message: string,
    customerEmail: string,
  ): Promise<DecisionResult> {
    const orderId = orderIdOf(decision);
    const order = orderId
      ? await this.orders.findCustomerOrder(orderId, customerEmail)
      : null;

    const doubts = findDoubts(decision, message, order);
    if (doubts.length > 0) return needsReview(decision, doubts);

    return { outcome: 'accepted', decision, order };
  }
}

function needsReview(
  decision: TicketDecision | null,
  reasons: string[],
): DecisionResult {
  return { outcome: 'needs_review', decision, reasons };
}
