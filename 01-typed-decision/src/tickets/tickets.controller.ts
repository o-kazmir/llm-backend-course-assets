import { Body, Controller, Post } from '@nestjs/common';
import { DecisionService } from './decision.service.js';
import { TicketDto } from './ticket.dto.js';
import { TicketsService } from './tickets.service.js';

@Controller('tickets')
export class TicketsController {
  constructor(
    private readonly tickets: TicketsService,
    private readonly decisions: DecisionService,
  ) {}

  @Post('draft-reply')
  async draftReply(@Body() { message }: TicketDto) {
    return { reply: await this.tickets.draftReply(message) };
  }

  @Post('decide')
  decide(@Body() { message }: TicketDto) {
    return this.decisions.decide(message);
  }
}
