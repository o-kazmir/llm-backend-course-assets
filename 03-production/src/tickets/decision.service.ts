import { Injectable, Logger } from '@nestjs/common';
import type { Order } from '../generated/prisma/client.js';
import type { LlmAnswer } from '../llm/llm-provider.js';
import { LlmService } from '../llm/llm.service.js';
import { ModelOutputError } from '../llm/model-output.error.js';
import { OrdersService } from '../orders/orders.service.js';
import { decideTicketPrompt } from '../prompts/decide-ticket.prompt.js';
import { findDoubts } from './decision-doubts.js';
import { findProblems } from './decision-problems.js';
import { orderIdOf, TicketDecision } from './decision.schema.js';

/** Модель, яка дала відповідь: основна чи запасна. null, якщо відповіді немає. */
type Model = string | null;

export type DecisionResult =
  | {
      outcome: 'accepted';
      decision: TicketDecision;
      order: Order | null;
      model: Model;
    }
  | {
      outcome: 'needs_review';
      decision: TicketDecision | null;
      reasons: string[];
      model: Model;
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
      // Помилки мережі, 429 і 5xx летять далі: їх повторить черга.
      if (error instanceof ModelOutputError) {
        return {
          outcome: 'needs_review',
          decision: null,
          reasons: [error.message],
          model: null,
        };
      }
      throw error;
    }
  }

  private async decideWithRetry(
    message: string,
    customerEmail: string,
  ): Promise<DecisionResult> {
    const first = await this.ask(message);
    const problems = findProblems(first.data, message);
    if (problems.length === 0)
      return this.checkDoubts(first, message, customerEmail);

    // Одна повторна спроба: показуємо моделі її відповідь і помилки в ній
    this.logger.warn(`Повторна спроба: ${problems.join('; ')}`);
    const second = await this.ask(message, {
      answer: JSON.stringify(first.data),
      problems,
    });
    const problemsAgain = findProblems(second.data, message);
    if (problemsAgain.length > 0) {
      return {
        outcome: 'needs_review',
        decision: second.data,
        reasons: problemsAgain,
        model: second.model,
      };
    }
    return this.checkDoubts(second, message, customerEmail);
  }

  private ask(
    message: string,
    retry?: { answer: string; problems: string[] },
  ): Promise<LlmAnswer<TicketDecision>> {
    return this.llm.parse(
      decideTicketPrompt,
      { message, retry },
      TicketDecision,
    );
  }

  /** Помилок немає, але чи можна рішенню довіряти? */
  private async checkDoubts(
    answer: LlmAnswer<TicketDecision>,
    message: string,
    customerEmail: string,
  ): Promise<DecisionResult> {
    const { data: decision, model } = answer;
    const orderId = orderIdOf(decision);
    const order = orderId
      ? await this.orders.findCustomerOrder(orderId, customerEmail)
      : null;

    const doubts = findDoubts(decision, message, order);
    if (doubts.length > 0) {
      return { outcome: 'needs_review', decision, reasons: doubts, model };
    }
    return { outcome: 'accepted', decision, order, model };
  }
}
