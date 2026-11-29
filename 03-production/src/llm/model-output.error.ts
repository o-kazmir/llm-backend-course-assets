/**
 * Модель відповіла, але відповіддю не можна скористатися:
 * вона обрізана або модель відмовилась. Це помилка змісту, а не мережі,
 * тому повторювати той самий запит немає сенсу.
 */
export class ModelOutputError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'ModelOutputError';
  }
}
