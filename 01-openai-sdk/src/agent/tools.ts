import { Injectable } from '@nestjs/common';
import type OpenAI from 'openai';
import { z } from 'zod';
import { OrdersService } from './orders.service.js';
import { REFUND_POLICY } from './refund-policy.js';

/** Опис інструментів для моделі: назва, коли викликати, JSON Schema аргументів. */
export const TOOLS: OpenAI.Responses.FunctionTool[] = [
  {
    type: 'function',
    name: 'find_order',
    description:
      'Знайти замовлення за номером: статус, товари, сума, дата доставки, номер ТТН.',
    strict: true,
    parameters: {
      type: 'object',
      properties: {
        orderId: {
          type: 'string',
          description: 'Номер замовлення з 5 цифр, наприклад 10234',
        },
      },
      required: ['orderId'],
      additionalProperties: false,
    },
  },
  {
    type: 'function',
    name: 'get_refund_policy',
    description: 'Отримати правила повернення товарів і коштів.',
    strict: true,
    parameters: {
      type: 'object',
      properties: {},
      required: [],
      additionalProperties: false,
    },
  },
];

const FindOrderArgs = z.object({ orderId: z.string() });

@Injectable()
export class ToolExecutor {
  constructor(private readonly orders: OrdersService) {}

  /** Виконує виклик інструмента. Помилки повертаємо моделі як дані, а не кидаємо. */
  run(name: string, rawArgs: string): unknown {
    try {
      const args: unknown = JSON.parse(rawArgs);
      switch (name) {
        case 'find_order': {
          const { orderId } = FindOrderArgs.parse(args);
          return (
            this.orders.findById(orderId) ?? {
              error: `Замовлення ${orderId} не знайдено`,
            }
          );
        }
        case 'get_refund_policy':
          return { policy: REFUND_POLICY };
        default:
          return { error: `Невідомий інструмент ${name}` };
      }
    } catch (error) {
      return { error: `Некоректні аргументи: ${(error as Error).message}` };
    }
  }
}
