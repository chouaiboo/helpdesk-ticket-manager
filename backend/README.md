# NorthDesk ITSM — Backend

Laravel 11 / PHP 8.3 REST API (Sanctum token auth, MySQL 8, Redis queues).

## Run locally (without Docker)

```bash
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve
php artisan queue:work   # notifications / reports
php artisan schedule:work # SLA recalculation + weekly report
```

## Tests

```bash
composer install
php artisan test   # Pest, SQLite in-memory
```

## Demo accounts (seed only, password `password`)

`admin@itsm.local`, `lead@itsm.local`, `agent@itsm.local`,
`agent2@itsm.local`, `user@itsm.local`

## Layout

- `app/Services` — PriorityMatrix, TicketStateMachine, SlaEngine, AssignmentService
- `app/Policies` — record-scope RBAC (own / group / all), also enforced in queries
- `app/Jobs` + `app/Mail` — queued template-based notifications, weekly report
- `app/Console/Commands` — `sla:recalculate` (every 5 min), `reports:weekly`
- `database/seeders` — demo users/groups/categories/SLAs/calendar/templates, ~200 tickets, 12 KB articles
