// Надсилає приклади звернень у запущений застосунок і показує, чим закінчилась обробка.
const BASE = `http://localhost:${process.env.PORT ?? 3000}`;

const TICKETS = [
  ['olena@example.com', 'Привіт, де моє замовлення 10234?'],
  ['andrii@example.com', 'Миска із замовлення #10235 приїхала розбитою, хочу повернути гроші.'],
  ['andrii@example.com', 'Хочу повернути корм із замовлення 10237, кіт його не їсть.'],
  ['maria@example.com', 'Будиночок із замовлення 10238 прийшов з тріснутою стінкою, поверніть гроші.'],
  ['olena@example.com', 'Хочу повернути замовлення 10235.'],
  ['olena@example.com', 'Хочу повернути лежанку.'],
  ['olena@example.com', 'Купуйте підписників недорого! Пишіть у телеграм.'],
];

for (const [customerEmail, message] of TICKETS) {
  const ticket = await post('/tickets', { customerEmail, message });
  const action = ticket.decisions?.at(-1)?.action;
  console.log(`\n> ${customerEmail}: ${message}`);
  console.log(`  ${ticket.status}  ${action?.type ?? ''}${action?.reason ? ` (${action.reason})` : ''}`);
  if (ticket.reply) console.log(`  Лист: ${ticket.reply}`);
  if (ticket.brief) console.log(`  Довідка для оператора: ${ticket.brief.summary}`);
}

async function post(path, body) {
  const response = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null);

  if (!response?.headers.get('content-type')?.includes('json')) {
    console.error(`Застосунок не відповідає на ${BASE}. Запустіть його: make start`);
    process.exit(1);
  }
  return response.json();
}
