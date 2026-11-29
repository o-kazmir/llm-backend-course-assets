import { Injectable } from '@nestjs/common';
import { assertNever } from '../common/assert-never.js';
import { PrismaService } from '../database/prisma.service.js';
import type { Ticket } from '../generated/prisma/client.js';
import { BriefAgent } from '../operator/brief-agent.service.js';
import type { Action, ReplyAction } from '../policy/action.js';
import { TicketsService } from '../tickets/tickets.service.js';
import { PaymentsService } from './payments.service.js';
import { ReplyService } from './reply.service.js';

type RefundAction = Extract<Action, { type: 'refund' }>;

@Injectable()
export class ActionExecutor {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tickets: TicketsService,
    private readonly payments: PaymentsService,
    private readonly replies: ReplyService,
    private readonly briefs: BriefAgent,
  ) {}

  async execute(ticket: Ticket, action: Action): Promise<void> {
    switch (action.type) {
      case 'refund':
        await this.refund(ticket.id, action);
        return this.resolveWithReply(ticket, action);
      case 'reject_refund':
      case 'send_order_status':
        return this.resolveWithReply(ticket, action);
      case 'ask_for_order_id': {
        const reply = await this.replies.write(ticket.message, action);
        return this.tickets.moveTo(ticket, 'WAITING_FOR_CUSTOMER', { reply });
      }
      case 'close':
        return this.tickets.moveTo(ticket, 'CLOSED');
      case 'send_to_operator': {
        const brief = await this.briefs.prepare(ticket, action.reason);
        return this.tickets.moveTo(
          ticket,
          'NEEDS_REVIEW',
          brief ? { brief } : {},
        );
      }
      default:
        return assertNever(action);
    }
  }

  /** Повторна обробка того самого звернення не поверне гроші двічі. */
  private async refund(ticketId: string, action: RefundAction) {
    const refund = await this.prisma.refund.upsert({
      where: { ticketId },
      create: { ticketId, orderId: action.orderId, amount: action.amount },
      update: {},
    });
    await this.payments.refund({
      orderId: refund.orderId,
      amount: refund.amount,
      idempotencyKey: refund.id,
    });
  }

  private async resolveWithReply(ticket: Ticket, action: ReplyAction) {
    const reply = await this.replies.write(ticket.message, action);
    await this.tickets.moveTo(ticket, 'RESOLVED', { reply });
  }
}
