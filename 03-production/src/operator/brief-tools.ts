import type OpenAI from 'openai';
import { z } from 'zod';
import type { Order } from '../generated/prisma/client.js';
import type { OrdersService } from '../orders/orders.service.js';
import { REFUND_POLICY } from '../policy/refund-policy.js';

const NO_ARGS = {
  type: 'object',
  properties: {},
  required: [],
  additionalProperties: false,
} as const;

export const BRIEF_TOOLS: OpenAI.Responses.FunctionTool[] = [
  {
    type: 'function',
    name: 'list_customer_orders',
    description:
      'Усі замовлення клієнта, який написав звернення: номер, статус, товари, сума, дата доставки.',
    strict: true,
    parameters: NO_ARGS,
  },
  {
    type: 'function',
    name: 'find_order',
    description: 'Одне замовлення клієнта за номером.',
    strict: true,
    parameters: {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'Номер замовлення з 5 цифр' },
      },
      required: ['orderId'],
      additionalProperties: false,
    },
  },
  {
    type: 'function',
    name: 'get_refund_policy',
    description: 'Правила повернення, за якими працює автоматика магазину.',
    strict: true,
    parameters: NO_ARGS,
  },
];

const FindOrderArgs = z.object({ orderId: z.string() });

/**
 * Інструменти агента. Лише читають, і лише дані клієнта, який написав звернення:
 * адресу клієнта знає код, модель її не передає і змінити не може.
 */
export class BriefTools {
  constructor(
    private readonly orders: OrdersService,
    private readonly customerEmail: string,
  ) {}

  /** Помилки повертаємо моделі як дані, а не кидаємо. */
  async run(name: string, rawArgs: string): Promise<unknown> {
    try {
      switch (name) {
        case 'list_customer_orders':
          return (await this.orders.findCustomerOrders(this.customerEmail)).map(
            toFacts,
          );
        case 'find_order': {
          const { orderId } = FindOrderArgs.parse(JSON.parse(rawArgs));
          const order = await this.orders.findCustomerOrder(
            orderId,
            this.customerEmail,
          );
          return order
            ? toFacts(order)
            : { error: `У клієнта немає замовлення ${orderId}` };
        }
        case 'get_refund_policy':
          return REFUND_POLICY;
        default:
          return { error: `Невідомий інструмент ${name}` };
      }
    } catch (error) {
      return { error: `Некоректні аргументи: ${(error as Error).message}` };
    }
  }
}

function toFacts(order: Order) {
  return {
    id: order.id,
    status: order.status,
    items: order.items,
    total: order.total,
    deliveredAt: order.deliveredAt?.toISOString().slice(0, 10) ?? null,
  };
}
