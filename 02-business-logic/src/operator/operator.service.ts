import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { ActionExecutor } from '../actions/action-executor.service.js';
import type { Ticket } from '../generated/prisma/client.js';
import { OrdersService } from '../orders/orders.service.js';
import type { Action } from '../policy/action.js';
import { TicketsService } from '../tickets/tickets.service.js';
import type { ResolveTicketDto } from './resolve-ticket.dto.js';

@Injectable()
export class OperatorService {
  constructor(
    private readonly tickets: TicketsService,
    private readonly orders: OrdersService,
    private readonly executor: ActionExecutor,
  ) {}

  async resolve(ticketId: string, dto: ResolveTicketDto) {
    const ticket = await this.tickets.get(ticketId);
    if (ticket.status !== 'NEEDS_REVIEW') {
      throw new ConflictException(
        `Звернення не чекає на оператора: ${ticket.status}`,
      );
    }

    const action = await this.toAction(ticket, dto);
    await this.tickets.recordDecision({
      ticketId,
      source: 'OPERATOR',
      outcome: 'resolved',
      action,
      comment: dto.comment,
    });
    await this.executor.execute(ticket, action);
    return this.tickets.get(ticketId);
  }

  /** Оператор обирає дію, але суму і замовлення все одно перевіряє код. */
  private async toAction(
    ticket: Ticket,
    dto: ResolveTicketDto,
  ): Promise<Action> {
    if (dto.action === 'close') return { type: 'close' };
    if (dto.action === 'ask_for_order_id') return { type: 'ask_for_order_id' };

    const order = dto.orderId
      ? await this.orders.findCustomerOrder(dto.orderId, ticket.customerEmail)
      : null;
    if (!order) {
      throw new BadRequestException('Вкажіть номер замовлення цього клієнта');
    }
    if (dto.action === 'refund') {
      return { type: 'refund', orderId: order.id, amount: order.total };
    }
    return { type: 'reject_refund', orderId: order.id, reason: dto.comment };
  }
}
