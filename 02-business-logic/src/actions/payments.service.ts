import { Injectable, Logger } from '@nestjs/common';

/**
 * Замість справжнього платіжного провайдера - лог.
 * Провайдер за ключем ідемпотентності не проведе той самий платіж двічі.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  async refund(payment: {
    orderId: string;
    amount: number;
    idempotencyKey: string;
  }) {
    this.logger.log(
      `Повернення ${payment.amount} грн за замовлення ${payment.orderId} (ключ ${payment.idempotencyKey})`,
    );
  }
}
