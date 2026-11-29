import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { TicketsService } from '../tickets/tickets.service.js';
import { OperatorService } from './operator.service.js';
import { ResolveTicketDto } from './resolve-ticket.dto.js';

/** Робоче місце оператора. У справжньому сервісі - лише для співробітників. */
@Controller('operator/tickets')
export class OperatorController {
  constructor(
    private readonly tickets: TicketsService,
    private readonly operator: OperatorService,
  ) {}

  @Get()
  list() {
    return this.tickets.listForReview();
  }

  @Post(':id/resolve')
  resolve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResolveTicketDto,
  ) {
    return this.operator.resolve(id, dto);
  }
}
