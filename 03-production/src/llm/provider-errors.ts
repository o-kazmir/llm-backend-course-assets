import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';

/**
 * Провайдер не відповів: мережа, таймаут, ліміт запитів, збій на його боці.
 * Лише в такому разі є сенс звертатися до іншого провайдера.
 */
export function isProviderUnavailable(error: unknown): boolean {
  // Таймаут - це теж помилка зʼєднання
  if (
    error instanceof OpenAI.APIConnectionError ||
    error instanceof Anthropic.APIConnectionError
  ) {
    return true;
  }
  if (error instanceof OpenAI.APIError || error instanceof Anthropic.APIError) {
    const status = error.status ?? 0;
    return status === 429 || status >= 500;
  }
  return false;
}
