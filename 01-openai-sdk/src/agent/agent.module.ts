import { Module } from '@nestjs/common';
import { AgentController } from './agent.controller.js';
import { AgentService } from './agent.service.js';
import { OrdersService } from './orders.service.js';
import { ToolExecutor } from './tools.js';

@Module({
  controllers: [AgentController],
  providers: [AgentService, ToolExecutor, OrdersService],
})
export class AgentModule {}
