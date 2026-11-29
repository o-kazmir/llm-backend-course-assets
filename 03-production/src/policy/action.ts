import type { OrderStatus } from '../generated/prisma/client.js';

/** Що робить сервіс зі зверненням. Обирають правила або оператор, ніколи - модель. */
export type Action =
  | { type: 'refund'; orderId: string; amount: number }
  | { type: 'reject_refund'; orderId: string; reason: string }
  | { type: 'send_order_status'; orderId: string; status: OrderStatus }
  | { type: 'ask_for_order_id' }
  | { type: 'close' }
  | { type: 'send_to_operator'; reason: string };

/** Дії, після яких клієнт отримує лист. */
export type ReplyAction = Extract<
  Action,
  {
    type: 'refund' | 'reject_refund' | 'send_order_status' | 'ask_for_order_id';
  }
>;

export function sendToOperator(reason: string): Action {
  return { type: 'send_to_operator', reason };
}
