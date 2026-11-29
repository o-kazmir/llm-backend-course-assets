import type { Order } from '../src/generated/prisma/client.js';
import type { OrdersService } from '../src/orders/orders.service.js';

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

/** Ті самі замовлення, що й у prisma/seed.ts, але в памʼяті: evals не потребують бази. */
const ORDERS: Order[] = [
  {
    id: '10234',
    customerEmail: 'olena@example.com',
    status: 'shipped',
    items: ['Когтеточка «Башта», 90 см'],
    total: 1450,
    createdAt: daysAgo(6),
    deliveredAt: null,
  },
  {
    id: '10235',
    customerEmail: 'andrii@example.com',
    status: 'delivered',
    items: ['Миска керамічна «Хвилька»'],
    total: 450,
    createdAt: daysAgo(7),
    deliveredAt: daysAgo(3),
  },
  {
    id: '10236',
    customerEmail: 'olena@example.com',
    status: 'processing',
    items: ['Лежанка «Хмаринка»'],
    total: 890,
    createdAt: daysAgo(1),
    deliveredAt: null,
  },
  {
    id: '10237',
    customerEmail: 'andrii@example.com',
    status: 'delivered',
    items: ['Корм сухий для котів, 10 кг'],
    total: 1890,
    createdAt: daysAgo(30),
    deliveredAt: daysAgo(25),
  },
  {
    id: '10238',
    customerEmail: 'maria@example.com',
    status: 'delivered',
    items: ['Будиночок для кота «Фортеця»'],
    total: 3200,
    createdAt: daysAgo(5),
    deliveredAt: daysAgo(2),
  },
];

export const EVAL_ORDERS = {
  findCustomerOrder: async (orderId: string, customerEmail: string) =>
    ORDERS.find(
      (order) => order.id === orderId && order.customerEmail === customerEmail,
    ) ?? null,
} as unknown as OrdersService;
