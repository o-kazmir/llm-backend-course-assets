import { Body, Controller, Post } from '@nestjs/common';
import { TicketDto } from './ticket.dto.js';
import { TicketsService } from './tickets.service.js';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Post('draft-reply')
  async draftReply(@Body() { message }: TicketDto) {
    return { reply: await this.tickets.draftReply(message) };
  }

  @Post('classify')
  classify(@Body() { message }: TicketDto) {
    return this.tickets.classify(message);
  }
}
