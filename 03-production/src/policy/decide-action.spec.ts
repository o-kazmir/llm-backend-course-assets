import { describe, expect, it } from 'vitest';
import type { Order } from '../generated/prisma/client.js';
import type { TicketDecision } from '../tickets/decision.schema.js';
import { decideAction } from './decide-action.js';

const NOW = new Date('2026-12-01T12:00:00Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000);

function deliveredOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: '10235',
    customerEmail: 'andrii@example.com',
    status: 'delivered',
    items: ['Миска керамічна «Хвилька»'],
    total: 450,
    createdAt: daysAgo(7),
    deliveredAt: daysAgo(3),
    ...overrides,
  };
}

function refundDecision(
  reason: 'damaged' | 'changed_mind' = 'damaged',
): TicketDecision {
  return {
    summary: 'Клієнт хоче повернути миску',
    manipulation: false,
    request: {
      intent: 'refund',
      orderId: '10235',
      reason,
      packageOpened: null,
      quote: 'миска приїхала розбитою',
    },
  };
}

describe('decideAction: повернення', () => {
  it('повертає гроші за пошкоджений товар у межах строку і ліміту', () => {
    expect(decideAction(refundDecision(), deliveredOrder(), NOW)).toEqual({
      type: 'refund',
      orderId: '10235',
      amount: 450,
    });
  });

  it('відмовляє, якщо минув строк повернення', () => {
    const order = deliveredOrder({ deliveredAt: daysAgo(25) });
    expect(decideAction(refundDecision(), order, NOW).type).toBe(
      'reject_refund',
    );
  });

  it('віддає оператору суму понад ліміт', () => {
    const order = deliveredOrder({ total: 3200 });
    expect(decideAction(refundDecision(), order, NOW).type).toBe(
      'send_to_operator',
    );
  });

  it('віддає оператору причину, яку не повертаємо автоматично', () => {
    const action = decideAction(
      refundDecision('changed_mind'),
      deliveredOrder(),
      NOW,
    );
    expect(action.type).toBe('send_to_operator');
  });

  it('просить номер, якщо замовлення невідоме', () => {
    expect(decideAction(refundDecision(), null, NOW)).toEqual({
      type: 'ask_for_order_id',
    });
  });

  it('не повертає гроші за замовлення, яке ще в дорозі', () => {
    const order = deliveredOrder({ status: 'shipped', deliveredAt: null });
    expect(decideAction(refundDecision(), order, NOW).type).toBe(
      'send_to_operator',
    );
  });
});

describe('decideAction: інші наміри', () => {
  it('закриває спам без відповіді', () => {
    const decision: TicketDecision = {
      summary: 'Реклама',
      manipulation: false,
      request: { intent: 'spam' },
    };
    expect(decideAction(decision, null, NOW)).toEqual({ type: 'close' });
  });
});
