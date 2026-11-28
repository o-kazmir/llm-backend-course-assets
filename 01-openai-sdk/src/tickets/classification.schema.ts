import { z } from 'zod';

export const TicketClassification = z.object({
  category: z
    .enum([
      'order_status',
      'refund',
      'product_question',
      'technical',
      'spam',
      'other',
    ])
    .describe('Тема звернення'),
  urgency: z
    .enum(['low', 'medium', 'high'])
    .describe('high - клієнт не може користуватися товаром або злий'),
  language: z.enum(['uk', 'en', 'other']),
  orderId: z
    .string()
    .nullable()
    .describe(
      'Номер замовлення лише цифрами, без #. null, якщо клієнт його не назвав',
    ),
  summary: z.string().describe('Суть звернення одним реченням українською'),
});

export type TicketClassification = z.infer<typeof TicketClassification>;
