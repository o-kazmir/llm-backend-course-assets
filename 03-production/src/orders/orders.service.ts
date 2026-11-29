import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { Order } from '../generated/prisma/client.js';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Замовлення клієнта. Чужого замовлення для нього не існує. */
  findCustomerOrder(
    orderId: string,
    customerEmail: string,
  ): Promise<Order | null> {
    return this.prisma.order.findFirst({
      where: { id: orderId, customerEmail },
    });
  }

  findCustomerOrders(customerEmail: string): Promise<Order[]> {
    return this.prisma.order.findMany({
      where: { customerEmail },
      orderBy: { createdAt: 'desc' },
    });
  }
}
