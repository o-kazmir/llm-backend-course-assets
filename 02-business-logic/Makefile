# Команди для запуску прикладу. `make` без аргументів показує їх список.
NODE_MIN := 22

.DEFAULT_GOAL := help
.PHONY: help start demo test db stop reset check-node check-docker check-env

help: ## Показати список команд
	@grep -E '^[a-z-]+:.*## ' Makefile | awk -F':.*## ' '{printf "  make %-8s %s\n", $$1, $$2}'

start: check-node check-env node_modules db ## Запустити базу і застосунок на http://localhost:3000
	npm run start:dev

demo: ## Надіслати приклади звернень у запущений застосунок
	node --env-file-if-exists=.env scripts/demo.mjs

test: node_modules ## Юніт-тести правил (без моделі і бази)
	npm test

db: check-docker ## Підняти PostgreSQL, застосувати міграції і засіяти замовлення
	docker compose up -d --wait
	npx prisma migrate deploy
	npx prisma db seed

stop: ## Зупинити PostgreSQL
	docker compose stop

reset: check-docker ## Стерти базу і створити заново
	docker compose down -v
	$(MAKE) --no-print-directory db

check-node:
	@node -e 'if (parseInt(process.versions.node) < $(NODE_MIN)) { console.error("Потрібен Node.js $(NODE_MIN)+, а встановлено " + process.version); process.exit(1) }'

check-docker:
	@docker info > /dev/null 2>&1 || { echo "Запустіть Docker: він потрібен для PostgreSQL"; exit 1; }

check-env: .env
	@grep -qE '^OPENAI_API_KEY=sk-.{10,}' .env || { echo "Вкажіть свій OPENAI_API_KEY у файлі .env і запустіть make start ще раз"; exit 1; }

.env:
	cp .env.example .env
	@echo "Створено .env з .env.example"

node_modules: package.json package-lock.json
	npm install
	@touch node_modules
