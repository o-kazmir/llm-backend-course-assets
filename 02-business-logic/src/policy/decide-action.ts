import { assertNever } from '../common/assert-never.js';
import type { Order } from '../generated/prisma/client.js';
import type { TicketDecision } from '../tickets/decision.schema.js';
import { sendToOperator, type Action } from './action.js';
import { REFUND_POLICY } from './refund-policy.js';

type RefundRequest = Extract<TicketDecision['request'], { intent: 'refund' }>;

/**
 * Бізнес-правила: що робити з розбором, якому можна довіряти.
 * Чиста функція: ні моделі, ні бази, лише дані на вході і дія на виході.
 */
export function decideAction(
  decision: TicketDecision,
  order: Order | null,
  now = new Date(),
): Action {
  const { request } = decision;

  switch (request.intent) {
    case 'order_status':
      if (!order) return { type: 'ask_for_order_id' };
      return {
        type: 'send_order_status',
        orderId: order.id,
        status: order.status,
      };
    case 'refund':
      return decideRefund(request, order, now);
    case 'spam':
      return { type: 'close' };
    case 'product_question':
      return sendToOperator('питання про товар: відповідає консультант');
    case 'other':
      return sendToOperator('запит поза автоматизацією');
    case 'unclear':
      return sendToOperator('незрозумілий запит');
    default:
      return assertNever(request);
  }
}

function decideRefund(
  request: RefundRequest,
  order: Order | null,
  now: Date,
): Action {
  if (!order) return { type: 'ask_for_order_id' };

  if (order.status !== 'delivered' || !order.deliveredAt) {
    return sendToOperator('замовлення ще не доставлене');
  }
  if (daysBetween(order.deliveredAt, now) > REFUND_POLICY.returnWindowDays) {
    const reason = `від доставки минуло більше ${REFUND_POLICY.returnWindowDays} днів`;
    return { type: 'reject_refund', orderId: order.id, reason };
  }
  if (!REFUND_POLICY.autoRefundReasons.includes(request.reason)) {
    return sendToOperator(`причина ${request.reason} потребує перевірки`);
  }
  if (order.total > REFUND_POLICY.autoRefundMaxAmount) {
    return sendToOperator(
      `сума ${order.total} грн більша за ліміт автоповернення`,
    );
  }
  return { type: 'refund', orderId: order.id, amount: order.total };
}

function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / 86_400_000);
}
