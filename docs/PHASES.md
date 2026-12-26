# Delivery phases

Each phase is runnable on its own (`docker compose up`, or `make demo` for the
frontend-only demo). All five phases ship in this repository.

## Phase 1 — Auth, users/roles, ticket CRUD, activity stream
- Sanctum token auth, login rate limiting, roles: end_user / agent / team_lead / admin.
- Shared ticket record (incident, service_request, problem, change),
  type-prefixed numbers, impact × urgency → priority, channel, caller/assignee/group.
- Activity stream: internal work notes vs customer-visible comments; audit
  trail on every field change; attachments with validation.

## Phase 2 — Groups, queues, assignment, state machine
- Assignment groups + membership, per-group queues, saved filters.
- Manual and round-robin (least-loaded) assignment.
- Enforced state machine with 422 on invalid transitions; reopen from Resolved.

## Phase 3 — SLA engine + notifications
- SLA definitions per type + priority; business calendar with working
  hours/days, timezone and holidays; pause on hold; near-breach (75%) and
  breach states; `sla:recalculate` scheduled every 5 minutes with one-time
  escalation.
- Email templates per event in DB, queued notification jobs, MailHog locally.

## Phase 4 — Knowledge base, dashboards, reports
- KB articles draft → in review → published, categories, search, comments,
  flagging, link article ↔ ticket.
- Agent/manager dashboard: open by priority/state/group, SLA compliance,
  average resolution, created-vs-resolved trend, drill-down to filtered lists.
- CSV export of any filtered ticket list; scheduled weekly report email.

## Phase 5 — Admin, seed data, documentation
- Admin UI for categories, priorities, states, SLA definitions, business
  calendars, email templates, users and groups — no code changes needed.
- Seeders: demo users per role, 4 groups, ~200 tickets, KB articles,
  calendars/holidays, templates.
- README with architecture, ERD, run instructions; Pest tests for the SLA
  engine, state machine and permissions; ESLint/Prettier on the frontend.

## Verification (25 Dec 2026, sandbox — no Docker daemon here)
- Backend: `php -l` 105/105, Pest **27 passed / 130 assertions** (state machine,
  SLA weekend/holiday/pause/breach/escalate-once, permissions, numbering,
  round-robin, auth rate limit, KB, dashboard, CSV).
- Frontend: `npm run build` + `npm run lint` (0 errors).
- Integration: Laravel (SQLite seed, 200 tickets) + React dev server crawled
  live in Chromium — login, dashboard, tickets, detail, queues, KB, reports,
  admin, new ticket: **zero console/HTTP errors**. Screenshots in
  `screenshots/` (demo 01–11, live API 12–14, incl. 390px and dark theme).
- Bugs caught by the live crawl and fixed: Sanctum stateful CSRF breaking
  token login, dashboard/queue/KB/activity/audit/attachment response shapes,
  missing GET attachments + KB comments endpoints, CORS origins, Redis PHP
  extension in the Docker image, unrealistic seeded SLA compliance.
- Remaining proof on a Docker machine: `cp .env.example .env && docker compose up --build`
  then http://localhost:8080 (first boot migrates + seeds).
