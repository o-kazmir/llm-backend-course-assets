import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { TicketProcessor } from './ticket-processor.service.js';
import { CreateTicketDto } from './ticket.dto.js';
import { TicketsService } from './tickets.service.js';

@Controller('tickets')
export class TicketsController {
  constructor(
    private readonly tickets: TicketsService,
    private readonly processor: TicketProcessor,
  ) {}

  /** Поки що обробляємо звернення одразу, у модулі 4 воно піде в чергу. */
  @Post()
  async create(@Body() dto: CreateTicketDto) {
    const ticket = await this.tickets.create(dto);
    return this.processor.process(ticket.id);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.tickets.get(id);
  }
}
