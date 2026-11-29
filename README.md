# LLM-Powered Backend on Nest.js: code examples

Complete, runnable code for the [«LLM-Powered Backend на Nest.js»](https://devs-hive.tech/courses/llm-backend) course on Devs Hive.

Across the course we build one service: the support-ticket pipeline of «Мурчик» (Murchyk), a fictional online shop for cat owners. The model reads a customer's message and returns typed data; plain code validates it and decides what happens next. Every folder is a self-contained snapshot of the project at the end of a module.

## Quick start

You need Node.js 22+, `make`, an [OpenAI API key](https://platform.openai.com/api-keys) and, from module 3 on, Docker (PostgreSQL and Redis run in containers; the app runs on your machine).

```bash
git clone https://github.com/o-kazmir/llm-backend-course-assets.git
cd llm-backend-course-assets
make start          # first run creates .env: put your OPENAI_API_KEY there and run it again
```

`make start` runs the latest module; `make start M=01` runs a specific one. Run `make` to list the commands (`test`, `evals`, `stats`, `reset`, ...). With the app running, send sample tickets from another terminal:

```bash
make demo
```

You can also send the requests from each module's `requests.http` (VS Code REST Client, JetBrains HTTP Client) or with curl.

## Modules

| Folder | Lessons | What it is |
|--------|---------|------------|
| [`01-typed-decision/`](01-typed-decision) | 6–9 | Nest.js on the bare OpenAI SDK: prompts as code, the ticket decision as a Zod discriminated union, checks beyond the schema with one retry, structural doubt signals |
| [`02-business-logic/`](02-business-logic) | 10–14 | Business rules as a pure function, the ticket state machine and decision log in PostgreSQL (Prisma), a read-only agent that briefs the operator, operator endpoints, idempotent refunds, the customer reply written after the action |
| [`03-production/`](03-production) | 15–19 | BullMQ queue with retries, Claude as a fallback provider, cost tracking, prompt caching and a daily budget, prompt injection defenses, decision stats in SQL, unit tests with a fake model and evals with LLM-as-judge |

### 01-typed-decision

| Endpoint | Lesson | What it does |
|----------|--------|--------------|
| `POST /tickets/draft-reply` | 6 | Draft reply to a customer from a versioned prompt |
| `POST /tickets/decide` | 7–9 | Typed decision: `accepted`, or `needs_review` with the reasons |

Orders live in memory (`src/orders/orders.service.ts`): `10234` shipped, `10235` delivered, `10236` processing.

### 02-business-logic

| Endpoint | Lesson | What it does |
|----------|--------|--------------|
| `POST /tickets` | 10–14 | Processes a ticket right away: decision, rules, action, reply |
| `GET /tickets/:id` | 11 | The ticket with its decision log |
| `GET /operator/tickets` | 13 | Tickets waiting for an operator, with the agent's brief |
| `POST /operator/tickets/:id/resolve` | 13 | The operator's decision: `refund`, `reject_refund`, `ask_for_order_id` or `close` |

Orders are seeded into PostgreSQL by `prisma/seed.ts` with dates relative to today, so the 14-day return window always behaves the same. Customers: `olena@example.com` (10234, 10236), `andrii@example.com` (10235, 10237), `maria@example.com` (10238).

### 03-production

The same endpoints, but `POST /tickets` answers `202` and a BullMQ worker processes the ticket in the background. Extra commands: `make test` (no model, no database), `make evals` (the golden set through the real model, costs a few cents), `make stats` (decision and cost stats from SQL). Set `ANTHROPIC_API_KEY` in `.env` to enable the Claude fallback.

## Notes

- The default model is `gpt-5.4-mini` (`OPENAI_MODEL` in `.env`). If it has been retired by the time you read this, use the current mini model from the OpenAI docs.
- Every model call logs the prompt name and version with token usage, so you can see what each request costs.
