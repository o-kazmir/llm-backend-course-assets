import type { OrderStatus } from '../generated/prisma/client.js';
import type { ReplyAction } from '../policy/action.js';

const ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
  processing: 'збирається на складі',
  shipped: 'відправлене і вже в дорозі',
  delivered: 'доставлене',
  cancelled: 'скасоване',
};

/** Факти для листа клієнту. Лист може розповісти лише про те, що зробив код. */
export function describeAction(action: ReplyAction): string {
  switch (action.type) {
    case 'refund':
      return `Повернення ${action.amount} грн за замовлення ${action.orderId} оформлено. Гроші надійдуть на картку протягом 3 робочих днів.`;
    case 'reject_refund':
      return `У поверненні за замовленням ${action.orderId} відмовлено: ${action.reason}.`;
    case 'send_order_status':
      return `Замовлення ${action.orderId} ${ORDER_STATUS_TEXT[action.status]}.`;
    case 'ask_for_order_id':
      return 'Щоб допомогти, нам потрібен номер замовлення. Надішліть його, будь ласка.';
  }
}
