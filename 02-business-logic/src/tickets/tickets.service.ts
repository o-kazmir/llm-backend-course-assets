import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type {
  Prisma,
  Ticket,
  TicketStatus,
} from '../generated/prisma/client.js';
import { canMove } from './ticket-status.js';
import type { CreateTicketDto } from './ticket.dto.js';

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTicketDto): Promise<Ticket> {
    return this.prisma.ticket.create({ data: dto });
  }

  async get(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: { decisions: { orderBy: { createdAt: 'asc' } } },
    });
    if (!ticket) throw new NotFoundException(`Звернення ${id} не знайдено`);
    return ticket;
  }

  listForReview() {
    return this.prisma.ticket.findMany({
      where: { status: 'NEEDS_REVIEW' },
      include: { decisions: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Перехід у новий статус лише за правилами state machine. */
  async moveTo(
    ticket: Ticket,
    to: TicketStatus,
    data: { reply?: string; brief?: Prisma.InputJsonValue } = {},
  ): Promise<void> {
    if (!canMove(ticket.status, to)) {
      throw new ConflictException(
        `Перехід ${ticket.status} → ${to} заборонено`,
      );
    }
    // Умова на старий статус: якщо звернення вже змінив хтось інший, оновлення не пройде
    const { count } = await this.prisma.ticket.updateMany({
      where: { id: ticket.id, status: ticket.status },
      data: { status: to, ...data },
    });
    if (count === 0) {
      throw new ConflictException(`Звернення ${ticket.id} вже змінили`);
    }
  }

  recordDecision(data: Prisma.DecisionUncheckedCreateInput) {
    return this.prisma.decision.create({ data });
  }
}
