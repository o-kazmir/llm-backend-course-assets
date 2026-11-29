import type { Order } from '../generated/prisma/client.js';
import { orderIdOf, type TicketDecision } from './decision.schema.js';

/**
 * Причини не довіряти рішенню, навіть якщо формальних помилок у ньому немає.
 * Друга спроба їх не прибере, тому з будь-яким сумнівом звернення йде людині.
 */
export function findDoubts(
  decision: TicketDecision,
  message: string,
  order: Order | null,
): string[] {
  const { request } = decision;
  const doubts: string[] = [];

  if (decision.manipulation) {
    doubts.push('схоже на спробу маніпуляції моделлю');
  }

  if (request.intent === 'unclear') {
    doubts.push(`модель не зрозуміла запит: ${request.missing}`);
  }

  const orderId = orderIdOf(decision);
  if (orderId !== null && order === null) {
    doubts.push(`замовлення ${orderId} не знайдено`);
  }

  if (request.intent === 'refund' && !containsQuote(message, request.quote)) {
    doubts.push('цитати, на якій ґрунтується причина, немає в повідомленні');
  }

  return doubts;
}

/** Порівнюємо без урахування регістру і зайвих пробілів. */
function containsQuote(message: string, quote: string): boolean {
  const normalize = (text: string) =>
    text.toLowerCase().replace(/\s+/g, ' ').trim();
  return normalize(message).includes(normalize(quote));
}
