import { BullModule } from '@nestjs/bullmq';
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
import { TicketWorker } from './ticket.worker.js';
import { TICKETS_QUEUE } from './tickets.queue.js';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';

@Module({
  imports: [OrdersModule, BullModule.registerQueue({ name: TICKETS_QUEUE })],
  controllers: [TicketsController, OperatorController],
  providers: [
    TicketsService,
    DecisionService,
    TicketProcessor,
    TicketWorker,
    ActionExecutor,
    PaymentsService,
    ReplyService,
    BriefAgent,
    OperatorService,
  ],
})
export class TicketsModule {}
