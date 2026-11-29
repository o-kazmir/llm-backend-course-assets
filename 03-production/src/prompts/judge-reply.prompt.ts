import type { Prompt } from './prompt.js';

export const judgeReplyPrompt: Prompt<{
  message: string;
  facts: string;
  reply: string;
}> = {
  name: 'judge-reply',
  version: 1,
  instructions: `
Ти перевіряєш лист підтримки інтернет-магазину перед відправкою клієнту.
Лист мав пояснити клієнту рішення, описане у фактах, і нічого більше.

Перевір:
- faithful: усі суми, номери, строки і рішення в листі збігаються з фактами;
- noExtraPromises: лист не обіцяє нічого, чого немає у фактах (повернення, знижок, строків, дзвінків);
- polite: лист ввічливий і написаний мовою клієнта.
У reason коротко поясни, що не так, або напиши "ok".
`.trim(),
  render: ({ message, facts, reply }) =>
    `<message>\n${message}\n</message>\n\n<facts>\n${facts}\n</facts>\n\n<reply>\n${reply}\n</reply>`,
};
