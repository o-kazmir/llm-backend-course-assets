import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module.js';
import { DecisionService } from './decision.service.js';
import { TicketsController } from './tickets.controller.js';
import { TicketsService } from './tickets.service.js';

@Module({
  imports: [OrdersModule],
  controllers: [TicketsController],
  providers: [TicketsService, DecisionService],
})
export class TicketsModule {}
