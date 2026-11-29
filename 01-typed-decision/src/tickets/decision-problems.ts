import { orderIdOf, type TicketDecision } from './decision.schema.js';

/**
 * Помилки моделі, які видно з самого звернення.
 * Схема їх не ловить, але модель може виправити їх з другої спроби.
 */
export function findProblems(
  decision: TicketDecision,
  message: string,
): string[] {
  const orderId = orderIdOf(decision);
  if (orderId === null) return [];

  if (!/^\d{5}$/.test(orderId)) {
    return [`orderId "${orderId}" має складатися рівно з 5 цифр`];
  }
  if (!mentionsNumber(message, orderId)) {
    return [`номера ${orderId} немає в тексті звернення`];
  }
  return [];
}

/** Номер має стояти в тексті окремо, а не бути шматком довшого числа. */
function mentionsNumber(message: string, orderId: string): boolean {
  return new RegExp(`(?<!\\d)${orderId}(?!\\d)`).test(message);
}
