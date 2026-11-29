import type { TicketStatus } from '../generated/prisma/client.js';

/** Куди звернення може перейти з кожного статусу. Будь-який інший перехід - помилка. */
const TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  NEW: ['NEEDS_REVIEW', 'WAITING_FOR_CUSTOMER', 'RESOLVED', 'CLOSED', 'FAILED'],
  NEEDS_REVIEW: ['WAITING_FOR_CUSTOMER', 'RESOLVED', 'CLOSED'],
  WAITING_FOR_CUSTOMER: ['NEW'],
  FAILED: ['NEW'],
  RESOLVED: [],
  CLOSED: [],
};

export function canMove(from: TicketStatus, to: TicketStatus): boolean {
  return TRANSITIONS[from].includes(to);
}
