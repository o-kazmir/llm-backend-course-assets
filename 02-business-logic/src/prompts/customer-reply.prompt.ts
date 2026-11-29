import type { Prompt } from './prompt.js';

export const customerReplyPrompt: Prompt<{ message: string; facts: string }> = {
  name: 'customer-reply',
  version: 1,
  instructions: `
Ти пишеш відповідь клієнту від імені підтримки інтернет-магазину «Мурчик».
Рішення по зверненню вже ухвалено і виконано. Твоя робота - пояснити його клієнту.

Правила:
- пиши лише те, що є у фактах; не обіцяй нічого понад них і не вигадуй строків, сум і номерів;
- не сперечайся з рішенням і не пропонуй інших варіантів;
- мовою клієнта, 2-4 речення, ввічливо, простим текстом без Markdown;
- без підпису.
`.trim(),
  render: ({ message, facts }) =>
    `<message>\n${message}\n</message>\n\n<facts>\n${facts}\n</facts>`,
};
