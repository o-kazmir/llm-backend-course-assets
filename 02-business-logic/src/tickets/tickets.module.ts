import { Module } from '@nestjs/common';
import { ActionExecutor } from '../actions/action-executor.service.js';
import { PaymentsService } from '../actions/payments.service.js';
import { ReplyService } from '../actions/reply.service.js';
import { BriefAgent } from '../operator/brief-agent.service.js';
import { OperatorController } from '../operator/operator.controller.js';
import { OperatorService } from '../operator/operator.service.js';
import { OrdersModule } from '../orders/orders.module.js';
import { DecisionService } from './decision.service.js';
import { TicketProcessor } from './ticket-processor.service.js';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';

@Module({
  imports: [OrdersModule],
  controllers: [TicketsController, OperatorController],
  providers: [
    TicketsService,
    DecisionService,
    TicketProcessor,
    ActionExecutor,
    PaymentsService,
    ReplyService,
    BriefAgent,
    OperatorService,
  ],
})
export class TicketsModule {}
