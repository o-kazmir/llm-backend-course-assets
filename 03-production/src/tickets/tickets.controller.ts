import { InjectQueue } from '@nestjs/bullmq';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import type { Queue } from 'bullmq';
import { CreateTicketDto } from './ticket.dto.js';
import {
  PROCESS_TICKET_OPTIONS,
  TICKETS_QUEUE,
  type ProcessTicketJob,
} from './tickets.queue.js';
import { TicketsService } from './tickets.service.js';

@Controller('tickets')
export class TicketsController {
  constructor(
    private readonly tickets: TicketsService,
    @InjectQueue(TICKETS_QUEUE) private readonly queue: Queue<ProcessTicketJob>,
  ) {}

  /** Приймаємо звернення одразу, а обробляємо у фоні. */
  @Post()
  @HttpCode(202)
  async create(@Body() dto: CreateTicketDto) {
    const ticket = await this.tickets.create(dto);
    // jobId = id звернення: та сама задача не потрапить у чергу двічі
    await this.queue.add(
      'process',
      { ticketId: ticket.id },
      { ...PROCESS_TICKET_OPTIONS, jobId: ticket.id },
    );
    return { id: ticket.id, status: ticket.status };
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.tickets.get(id);
  }
}
