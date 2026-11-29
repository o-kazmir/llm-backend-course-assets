-- Статистика конвеєра за останні 7 днів. Запуск: make stats

\echo '\n=== Рішення за днями: скільки звернень і яка частка пішла людині ==='
SELECT date_trunc('day', "createdAt")::date AS day,
       count(*) AS decisions,
       round(100.0 * count(*) FILTER (WHERE action->>'type' = 'send_to_operator') / count(*), 1) AS to_operator_pct
FROM "Decision"
WHERE source = 'MODEL' AND "createdAt" > now() - interval '7 days'
GROUP BY 1 ORDER BY 1;

\echo '\n=== Наміри: розподіл за тиждень (різкі зміни - привід розібратися) ==='
SELECT output->'request'->>'intent' AS intent, count(*) AS decisions
FROM "Decision"
WHERE source = 'MODEL' AND "createdAt" > now() - interval '7 days'
GROUP BY 1 ORDER BY 2 DESC;

\echo '\n=== Чому звернення йдуть людині ==='
SELECT action->>'reason' AS reason, count(*) AS tickets
FROM "Decision"
WHERE action->>'type' = 'send_to_operator' AND "createdAt" > now() - interval '7 days'
GROUP BY 1 ORDER BY 2 DESC LIMIT 10;

\echo '\n=== Що вирішили оператори ==='
SELECT action->>'type' AS operator_action, count(*) AS tickets
FROM "Decision"
WHERE source = 'OPERATOR' AND "createdAt" > now() - interval '7 days'
GROUP BY 1 ORDER BY 2 DESC;

\echo '\n=== Хто ухвалював рішення: основна модель, запасна, версія промпту ==='
SELECT model, prompt, count(*) AS decisions
FROM "Decision"
WHERE source = 'MODEL' AND "createdAt" > now() - interval '7 days'
GROUP BY 1, 2 ORDER BY 3 DESC;

\echo '\n=== Вартість за днями і промптами ==='
SELECT date_trunc('day', "createdAt")::date AS day, prompt, count(*) AS calls,
       round(sum("costUsd")::numeric, 4) AS cost_usd,
       round(100.0 * sum("cachedTokens") / nullif(sum("inputTokens"), 0), 1) AS cached_pct
FROM "LlmCall"
WHERE "createdAt" > now() - interval '7 days'
GROUP BY 1, 2 ORDER BY 1, 4 DESC;

\echo '\n=== Середня вартість одного звернення ==='
SELECT round((SELECT sum("costUsd") FROM "LlmCall" WHERE "createdAt" > now() - interval '7 days')::numeric
       / nullif((SELECT count(*) FROM "Ticket" WHERE "createdAt" > now() - interval '7 days'), 0), 5) AS usd_per_ticket;
