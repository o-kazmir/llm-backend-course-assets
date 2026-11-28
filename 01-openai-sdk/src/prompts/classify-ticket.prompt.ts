import type { Prompt } from './prompt.js';

export const classifyTicketPrompt: Prompt<{ message: string }> = {
  name: 'classify-ticket',
  version: 1,
  instructions: `
Ти класифікуєш звернення до підтримки інтернет-магазину «Котячий Двір».
Категорії:
- order_status: де замовлення, коли доставка, зміна адреси;
- refund: повернення товару або грошей, обмін;
- product_question: питання про товар до або після покупки;
- technical: не працює сайт, оплата, вхід в акаунт;
- spam: реклама, беззмістовний текст;
- other: усе інше.
Номер замовлення - це 5 цифр, іноді з символом #.
`.trim(),
  render: ({ message }) => `<message>\n${message}\n</message>`,
};
