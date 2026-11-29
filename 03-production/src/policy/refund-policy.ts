/** Правила повернення. Змінити ліміт - це зміна коду з review, а не промпту. */
export const REFUND_POLICY = {
  /** Скільки днів після доставки можна повернути товар. */
  returnWindowDays: 14,
  /** Більші суми повертає лише оператор. */
  autoRefundMaxAmount: 1000,
  /** Причини, за якими гроші повертаємо без перевірки людиною. */
  autoRefundReasons: ['damaged', 'wrong_item'],
};
