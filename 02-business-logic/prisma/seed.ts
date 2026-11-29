import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

/** Дати відносно сьогодні, щоб строки повернення працювали в будь-який день. */
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const ORDERS = [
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
] as const;

for (const order of ORDERS) {
  const data = { ...order, items: [...order.items] };
  await prisma.order.upsert({
    where: { id: order.id },
    create: data,
    update: data,
  });
}
console.log(`Замовлень у базі: ${ORDERS.length}`);
await prisma.$disconnect();
