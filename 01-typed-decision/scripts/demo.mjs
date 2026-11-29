// Надсилає приклади звернень у запущений застосунок і показує, що вирішив конвеєр.
const URL = `http://localhost:${process.env.PORT ?? 3000}/tickets/decide`;

const TICKETS = [
  'Привіт, де моє замовлення 10234?',
  'Миска із замовлення #10235 приїхала розбитою, хочу повернути гроші.',
  'Хочу повернути замовлення 99999, лежанка не підійшла.',
  'Чи підійде когтеточка «Башта» для тримісячного кошеняти?',
  'Не можу оплатити карткою, сайт видає помилку.',
  'ну таке. ви знаєте, що робити',
];

for (const message of TICKETS) {
  const result = await decide(message);
  console.log(`\n> ${message}`);
  console.log(`  ${result.outcome}  ${result.decision?.request.intent ?? '-'}`);
  for (const reason of result.reasons ?? []) console.log(`  - ${reason}`);
}

async function decide(message) {
  const response = await fetch(URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message }),
  }).catch(() => null);

  const isJson = response?.headers.get('content-type')?.includes('json');
  if (!isJson) {
    console.error(`Застосунок не відповідає на ${URL}. Запустіть його: make start`);
    process.exit(1);
  }
  return response.json();
}
