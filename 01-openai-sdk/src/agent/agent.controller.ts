import { Body, Controller, Post } from '@nestjs/common';
import { TicketDto } from '../tickets/ticket.dto.js';
import { AgentService } from './agent.service.js';

@Controller('tickets')
export class AgentController {
  constructor(private readonly agent: AgentService) {}

  @Post('answer')
  answer(@Body() { message }: TicketDto) {
    return this.agent.answer(message);
  }
}
