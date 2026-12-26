# NorthDesk ITSM

A clean, neutral IT service management platform: incidents, service requests,
problems and changes on one record model, with assignment groups, an SLA
engine on a business calendar, a knowledge base, dashboards, notifications,
reporting and full admin configuration from the UI.

**Stack:** React (Vite + TypeScript) · Laravel 11 (PHP 8.3) REST API ·
MySQL 8 · Redis (queues/cache) · Sanctum auth · Docker Compose · MailHog.

## Quick start (Docker)

```bash
cp .env.example .env        # change the DB passwords
docker compose up --build   # or: make up
```

Then open <http://localhost:8080>. First boot migrates and seeds demo data
(users, 4 groups, ~200 tickets, KB articles, SLA definitions, templates).
MailHog UI: <http://localhost:8025>.

Demo accounts (seed data only — change/remove before any real deployment),
password `password` for all:

| Role | Email |
|---|---|
| Admin | admin@itsm.local |
| Team lead | lead@itsm.local |
| Agent | agent@itsm.local |
| End user | user@itsm.local |

## Frontend-only demo (no Docker/PHP)

```bash
make demo        # or: cd frontend && npm install && VITE_DEMO_MODE=true npm run dev
```

Runs the full UI on deterministic in-memory demo data (same typed API client),
including creating tickets, transitions, assignment and KB editing.

## Architecture

```mermaid
flowchart LR
  Browser -->|HTTP :8080| Nginx
  Nginx -->|static SPA| React[React build]
  Nginx -->|/api FastCGI| FPM[php-fpm · Laravel 11]
  FPM --> MySQL[(MySQL 8)]
  FPM --> Redis[(Redis)]
  Queue[queue worker] --> Redis
  Queue --> MailHog
  Scheduler[scheduler] -->|sla:recalculate · reports:weekly| FPM
```

- **Backend** (`backend/`): REST API, Sanctum tokens, policies/gates, form
  request validation, API resources, queued notification jobs, scheduler for
  SLA recalculation/escalation and the weekly report, soft deletes, audit
  trail on every ticket field change, login rate limiting.
- **Frontend** (`frontend/`): React Router, TanStack Query, typed API client,
  accessible hand-rolled components, custom SVG charts, light/dark theme,
  keyboard shortcuts (`g d/t/q/k`, `n`, `/`, `?`), responsive 390px–1440px.
- **Docker**: `mysql`, `redis`, `mailhog`, `backend` (php-fpm), `queue`,
  `scheduler`, `nginx` (multi-stage node build → static SPA + FastCGI proxy).
  No secrets in images: `APP_KEY` is generated on first boot into the storage
  volume; DB credentials come from `.env`.

## Domain model (ERD)

```mermaid
erDiagram
  USERS ||--o{ TICKETS : "caller"
  USERS ||--o{ TICKETS : "assigned_to"
  GROUPS ||--o{ TICKETS : "assignment_group"
  GROUPS }o--o{ USERS : "group_user"
  TICKETS ||--o{ TICKET_ACTIVITIES : "work notes / comments"
  TICKETS ||--o{ TICKET_AUDITS : "field changes"
  TICKETS ||--o{ ATTACHMENTS : ""
  TICKETS }o--o{ KB_ARTICLES : "kb_article_ticket"
  KB_ARTICLES ||--o{ KB_COMMENTS : ""
  KB_ARTICLES ||--o{ KB_FLAGS : ""
  SLA_DEFINITIONS ||--o{ TICKETS : "type + priority"
  BUSINESS_CALENDARS ||--o{ HOLIDAYS : ""
  USERS ||--o{ SAVED_FILTERS : ""
```

Key rules:

- **Numbers:** `INC/REQ/PRB/CHG` + 7-digit sequence, one shared `tickets` table.
- **Priority:** impact (1–3) × urgency (1–3) matrix → priority 1–5.
- **State machine:** New → Assigned → In Progress ⇄ On Hold → Resolved →
  Closed, plus Cancelled; Resolved can reopen to In Progress. Invalid
  transitions return 422.
- **RBAC + record scope:** end users see their own tickets, agents their own
  + their groups', team leads/admins everything. Internal work notes are
  never visible to end users. Enforced in query scopes and policies.
- **SLA:** definitions per type + priority (response/resolution minutes),
  business calendar (working days/hours, timezone, holidays), pause while
  On Hold, near-breach at 75% elapsed, breach flags, `sla:recalculate` every
  5 minutes escalates breached tickets once and notifies.
- **Assignment:** manual or round-robin (least-loaded group member).
- **Notifications:** DB email templates per event with `{{placeholders}}`,
  sent via queued jobs. **Reporting:** CSV export of any filtered list +
  scheduled weekly report email.

## Phases

All five phases are in this codebase; each is independently demonstrable:

1. Auth, users/roles, ticket CRUD, activity stream.
2. Groups, queues, assignment, state machine.
3. SLA engine + notifications.
4. Knowledge base, dashboards, reports.
5. Admin configuration screens, demo seed data, documentation.

See `docs/PHASES.md` for the per-phase checklist and verification notes.

## Commands

```bash
make up            # build + start everything
make logs          # follow logs
make seed          # re-run seeders
make fresh         # wipe DB + reseed (destructive)
make test          # Pest feature tests + frontend lint/build
make demo          # frontend-only demo
docker compose exec backend php artisan sla:recalculate   # run SLA engine now
```

## Tests

- Backend (Pest): state machine, SLA business-hours/pause/breach math,
  permissions/record scope, numbering + priority matrix, auth.
  `docker compose exec backend php artisan test` (SQLite in-memory).
- Frontend: `npm run lint`, `npm run build` (TypeScript strict).

## Security notes

Every endpoint validated via form requests; login throttled; soft deletes;
activity/audit logging; attachment mime/size allowlist; no credentials in
code (demo seed password is documented above and must be rotated/removed for
production); security headers in nginx. Set `APP_ENV=production`,
`APP_DEBUG=false` and real secrets in `.env` before deploying.
