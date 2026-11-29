import type { JobsOptions } from 'bullmq';

export const TICKETS_QUEUE = 'tickets';

export interface ProcessTicketJob {
  ticketId: string;
}

export const PROCESS_TICKET_OPTIONS: JobsOptions = {
  // Мережа, ліміти, збій провайдера: повторюємо через 10 с, 20 с, 40 с, 80 с
  attempts: 5,
  backoff: { type: 'exponential', delay: 10_000 },
  removeOnComplete: 1_000,
};
