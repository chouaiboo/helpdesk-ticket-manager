.PHONY: up down restart build logs ps seed fresh test test-backend lint format shell-backend shell-mysql demo

up: ## Build and start the whole stack (app on http://localhost:8080)
	docker compose up --build -d
	@echo "NorthDesk ITSM: http://localhost:$${APP_PORT:-8080}  MailHog: http://localhost:$${MAILHOG_UI_PORT:-8025}"

down: ## Stop the stack (data volumes kept)
	docker compose down

restart:
	docker compose restart

build:
	docker compose build

logs:
	docker compose logs -f --tail=100

ps:
	docker compose ps

seed: ## Re-run seeders (idempotent demo data)
	docker compose exec backend php artisan db:seed --force

fresh: ## DESTRUCTIVE: wipe DB and reseed demo data
	docker compose exec backend php artisan migrate:fresh --seed --force

test: test-backend ## Run all tests
	cd frontend && npm run lint && npm run build

test-backend: ## Pest feature tests (SQLite in-memory)
	docker compose exec backend php artisan test

lint:
	cd frontend && npm run lint

format:
	cd frontend && npm run format

shell-backend:
	docker compose exec backend sh

shell-mysql:
	docker compose exec mysql mysql -u$${DB_USERNAME:-northdesk} -p$${DB_PASSWORD:-northdesk_secret} $${DB_DATABASE:-northdesk}

demo: ## Frontend-only demo (no Docker/PHP needed), http://localhost:5173
	cd frontend && npm install && VITE_DEMO_MODE=true npm run dev
