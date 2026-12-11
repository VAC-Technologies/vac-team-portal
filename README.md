# VAC Technologies — Team Workspace Portal

Internal team collaboration, sprint tracking, project monitoring, and operations portal for **VAC Technologies**.

## Features

- **Role-Based Team Authentication:** Signed HMAC session cookie (`vac_portal_session`) for leadership and core team roles (`Founder`, `CEO`, `Marketing Head`, `BDE`).
- **Workspace Dashboard:** Hybrid dark slate-navy sidebar with light workspace canvas (and dark mode toggle), 3-column featured project showcase cards, and live sprint queue & leadership feed.
- **Projects & Tasks Management:** Filterable project portfolio with status/progress tracking (`Active`, `In Review`, `Planning`, `Shipped`) and 4-column Kanban sprint board (`Backlog`, `In Progress`, `Review`, `Done`).
- **Team Directory & Website Leads:** Live role directory and automatic read-sync of public website inquiries when sharing the same PostgreSQL `DATABASE_URL`.
- **Help Center & Announcements:** Internal team feed publisher and Help Center support dialog backed by Next.js App Router API routes and PostgreSQL (`pg` + `zod`), with automatic `.data/portal.json` local dev fallback when `DATABASE_URL` is unset.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (or `npx next dev -p 3005`).

## Environment Variables (Production / Vercel / Render)

Set these environment variables in your deployment settings (see `.env.example`):

- `DATABASE_URL` — PostgreSQL connection string (Neon, Supabase, etc.)
- `PORTAL_SESSION_SECRET` — Long random string for HMAC session cookie signing
- `PORTAL_TEAM_PASSCODE` — Optional passcode override for seeded team accounts
- `GROQ_API_KEY` — Groq API key (`gsk_...`) for the workspace AI chatbot agent
- `GROQ_MODEL` — Optional default Groq model (`llama-3.3-70b-versatile` or `llama-3.1-8b-instant`)

Schema tables and seed records are provisioned automatically on first request, or can be applied directly via [db/schema.sql](db/schema.sql).
