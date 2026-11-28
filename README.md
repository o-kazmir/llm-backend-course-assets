# LLM Backend on Nest.js: code examples

Complete, runnable code for the [«LLM-бекенд на Nest.js: від першого запиту до продакшну»](https://devs-hive.tech/courses/llm-backend) course on Devs Hive. Across the course we build one service: customer support for «Котячий Двір», a fictional online shop for cat owners. The code matches the lessons, so you can compare your own work or run the finished version.

## What's where

| Folder | Lessons | What it is |
|--------|---------|------------|
| [`01-openai-sdk/`](01-openai-sdk) | 6–8 | Nest.js on the bare OpenAI SDK: prompts as code, structured output with Zod, tool calling and a hand-written agent loop |

More folders arrive with the next modules (LangChain and LangGraph, then production concerns).

## Requirements

- Node.js 22+
- An OpenAI API key

## Quick start

```bash
cd 01-openai-sdk
cp .env.example .env              # add your OPENAI_API_KEY
npm install
npm run start:dev                 # http://localhost:3000
```

Then send the requests from [`01-openai-sdk/requests.http`](01-openai-sdk/requests.http) (VS Code REST Client, JetBrains HTTP Client) or with curl:

```bash
curl -X POST localhost:3000/tickets/answer \
  -H 'content-type: application/json' \
  -d '{"message":"Привіт, де моє замовлення 10234?"}'
```

### 01-openai-sdk

| Endpoint | Lesson | What it does |
|----------|--------|--------------|
| `POST /tickets/draft-reply` | 6 | Draft reply to a customer from a versioned prompt |
| `POST /tickets/classify` | 7 | Category, urgency, language and order number as typed JSON |
| `POST /tickets/answer` | 8 | Agent loop with `find_order` and `get_refund_policy` tools |

Orders live in memory (`src/agent/orders.service.ts`): `10234` shipped, `10235` delivered, `10236` processing.

## Notes

- The default model is `gpt-5.4-mini` (`OPENAI_MODEL` in `.env`). If it has been retired by the time you read this, use the current mini model from the OpenAI docs.
- Every model call logs the prompt name and version with token usage, so you can see what each request costs.
