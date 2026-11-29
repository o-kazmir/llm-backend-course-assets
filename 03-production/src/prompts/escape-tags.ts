/**
 * Текст клієнта загортаємо в теги. Щоб він не міг «закрити» тег
 * і дописати свої інструкції поза ним, кутові дужки замінюємо.
 */
export function escapeTags(text: string): string {
  return text.replaceAll('<', '‹').replaceAll('>', '›');
}
