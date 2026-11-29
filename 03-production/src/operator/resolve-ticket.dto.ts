import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export const OPERATOR_ACTIONS = [
  'refund',
  'reject_refund',
  'ask_for_order_id',
  'close',
] as const;

export class ResolveTicketDto {
  @IsIn(OPERATOR_ACTIONS)
  action: (typeof OPERATOR_ACTIONS)[number];

  /** Потрібен для refund і reject_refund. Суму бере код із замовлення. */
  @IsOptional()
  @IsString()
  orderId?: string;

  /** Чому оператор так вирішив: потрапляє в журнал рішень. */
  @IsString()
  @MinLength(3)
  comment: string;
}
