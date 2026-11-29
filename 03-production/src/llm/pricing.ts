import type { LlmUsage } from './llm-provider.js';

/**
 * Ціни в доларах за мільйон токенів. Актуальні - на сторінках провайдерів,
 * а тут лише порядок величин для обліку.
 */
const PRICES: Record<
  string,
  { input: number; cachedInput: number; output: number }
> = {
  'gpt-5.4-mini': { input: 0.75, cachedInput: 0.075, output: 4.5 },
  'claude-opus-5-5': { input: 4, cachedInput: 0.2, output: 20 },
};

function priceOf(model: string) {
  return Object.entries(PRICES).find(([name]) => model.startsWith(name))?.[1];
}

export function hasPrice(model: string): boolean {
  return priceOf(model) !== undefined;
}

export function costUsd(model: string, usage: LlmUsage): number {
  const price = priceOf(model);
  if (!price) return 0;

  const uncached = usage.inputTokens - usage.cachedTokens;
  const total =
    uncached * price.input +
    usage.cachedTokens * price.cachedInput +
    usage.outputTokens * price.output;
  return total / 1_000_000;
}
