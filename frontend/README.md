# NorthDesk ITSM — Frontend

React + Vite + TypeScript frontend for the NorthDesk ITSM platform.

## Run

```bash
npm install
cp .env.example .env   # VITE_API_URL=/api, VITE_DEMO_MODE=false
npm run dev            # http://localhost:5173
npm run build          # type-check + production build to dist/
npm run lint
```

## Demo mode

With no backend running, open the login screen and choose **Explore demo** (or set
`VITE_DEMO_MODE=true`). The app then runs entirely on deterministic seeded data
(~200 tickets) behind the same typed API client, and every mutation works in memory.
A "Demo data" badge is shown in the sidebar.

Demo accounts (password `password` for all):

| Email | Role |
| --- | --- |
| admin@itsm.local | admin |
| lead@itsm.local | team_lead |
| agent@itsm.local | agent |
| user@itsm.local | end_user |

If the API is unreachable at login, the app falls back to demo mode automatically.

## Structure

- `src/api/client.ts` — typed API client (REST per contract, demo switch)
- `src/api/demo.ts` — seeded in-memory implementation of the same interface
- `src/types.ts` — shared types, priority matrix, state machine
- `src/components/` — layout, accessible UI primitives, hand-rolled SVG charts
- `src/pages/` — Dashboard, Tickets, Ticket detail/new, Queues, KB, Reports, Admin, Login
- `src/hooks/app.tsx` — auth/session, theme, toasts

Keyboard: `g` then `d/t/q/k`, `n` new ticket, `/` search, `?` shortcuts, `Esc` close.
Light/dark theme is persisted; layout is responsive from 390px to 1440px.
