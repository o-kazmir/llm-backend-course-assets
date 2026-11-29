import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { TicketProcessor } from './ticket-processor.service.js';
import { TICKETS_QUEUE, type ProcessTicketJob } from './tickets.queue.js';
import { TicketsService } from './tickets.service.js';

@Processor(TICKETS_QUEUE, { concurrency: 5 })
export class TicketWorker extends WorkerHost {
  private readonly logger = new Logger(TicketWorker.name);

  constructor(
    private readonly processor: TicketProcessor,
    private readonly tickets: TicketsService,
  ) {
    super();
  }

  async process(job: Job<ProcessTicketJob>) {
    await this.processor.process(job.data.ticketId);
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<ProcessTicketJob>, error: Error) {
    const attempts = job.opts.attempts ?? 1;
    this.logger.warn(
      `Звернення ${job.data.ticketId}, спроба ${job.attemptsMade}/${attempts}: ${error.message}`,
    );
    // Ще буде повтор
    if (job.attemptsMade < attempts) return;
    await this.tickets.markFailed(job.data.ticketId);
  }
}
