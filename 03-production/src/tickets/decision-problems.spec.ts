import { describe, expect, it } from 'vitest';
import { findProblems } from './decision-problems.js';
import type { TicketDecision } from './decision.schema.js';

function orderStatus(orderId: string | null): TicketDecision {
  return {
    summary: 'Клієнт питає про замовлення',
    manipulation: false,
    request: { intent: 'order_status', orderId },
  };
}

describe('findProblems', () => {
  it('не має претензій до номера, який стоїть у тексті', () => {
    expect(findProblems(orderStatus('10234'), 'Де замовлення 10234?')).toEqual(
      [],
    );
  });

  it('ловить номер не з 5 цифр', () => {
    expect(
      findProblems(orderStatus('#10234'), 'Де замовлення #10234?'),
    ).toHaveLength(1);
  });

  it('ловить номер, якого немає в тексті', () => {
    expect(
      findProblems(orderStatus('10234'), 'Де моє замовлення?'),
    ).toHaveLength(1);
  });

  it('не приймає шматок довшого числа', () => {
    expect(
      findProblems(orderStatus('02345'), 'Замовлення 102345 не прийшло'),
    ).toHaveLength(1);
  });
});
