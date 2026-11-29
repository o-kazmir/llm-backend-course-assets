import { z } from 'zod';

/** Довідка для оператора. Це підказка людині, а не рішення. */
export const OperatorBrief = z.object({
  summary: z
    .string()
    .describe(
      'Що сталося і чому звернення потрапило до оператора, 1-2 речення',
    ),
  facts: z
    .array(z.string())
    .describe('Факти, отримані з інструментів: номери, статуси, дати, суми'),
  suggestion: z
    .enum(['refund', 'reject_refund', 'ask_for_order_id', 'close', 'other'])
    .describe('Що ти порадив би оператору'),
  orderId: z
    .string()
    .nullable()
    .describe('Номер замовлення, якого стосується звернення'),
});

export type OperatorBrief = z.infer<typeof OperatorBrief>;
