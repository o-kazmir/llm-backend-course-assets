/** Промпт як код: інструкції, шаблон вхідних даних і версія для логів. */
export interface Prompt<TInput> {
  name: string;
  version: number;
  instructions: string;
  render: (input: TInput) => string;
}
