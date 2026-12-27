# SpeakerSite: a speaking website with its own CRM

A public website for a professional speaker plus a private admin CRM that runs the booking business behind it. A visitor fills in the inquiry form, which creates a lead in the CRM. The lead is worked through the pipeline and becomes a booked event, and that event carries the contract, invoices, payments and compliance details.

The CRM also has optional fields for fair-market-value notes and CMS Open Payments (Sunshine Act) details. Engagements paid by healthcare companies need these for their record-keeping.

> **Status:** in active development. The CRM core (phases 1–5) is done. The public site pages and the CRM features below are next.

## Tech stack

| Layer | Choices |
|---|---|
| **API** | .NET 11 minimal APIs, organized by feature (`Features/<Area>/…Endpoints.cs`) |
| **Data** | PostgreSQL 16 · Entity Framework Core 9 (Npgsql) · code-first migrations |
| **Auth** | ASP.NET Core Identity with cookie auth (`SameSite=Strict`) and an `AdminOnly` policy |
| **Frontend** | React 19 · TypeScript · Vite · TanStack Router (file-based) · TanStack Query |
| **UI** | Tailwind CSS v4 · shadcn/ui (Base UI) |
| **API contract** | OpenAPI document from the API → `openapi-typescript` → typed `openapi-fetch` client |
| **AI** | Claude (`claude-opus-5-5`) through the official Anthropic .NET SDK, with structured JSON output and server-side fallback if a request is declined |
| **Tests** | xUnit (backend) · oxlint and `tsc` (frontend) · Playwright-driven end-to-end checks during development |
| **Hosting** | Cloudflare Workers (static site) and Cloudflare Containers (API) · Neon Postgres · an all-in-one `Dockerfile` for other hosts · `docker-compose` for local Postgres and Mailpit |

## Features

### Public site (natelandon.com)
- **Pages:** Home, About, Talks, Media kit and Book Nate. All the copy is in `frontend/src/site/content.ts`, so it can be edited without touching the layout.
- **Design:** clean and minimal, with one typeface (Public Sans) and one accent color (spruce green). It's scoped to the public site, so the admin keeps its own styling. It works on phones and supports keyboard focus and reduced motion.
- **Media kit:** short and long bios and a host introduction, each with a copy button, plus downloadable photos and the tech and stage needs.
- **Photos:** resized for the web, with their embedded metadata (including any GPS location) removed.
- **Inquiry form** (`/contact`): saves the visitor as a contact (updating them if their email already exists), adds their organization if they name one, and creates a lead in the pipeline. Spam protection:
  - a hidden honeypot field that only bots fill in
  - a limit of 5 submissions per hour

### Admin CRM (`/admin`, sign-in required)
- **Contacts and organizations:** add, edit and delete both, and link each contact to an organization.
- **Leads pipeline:** a board with columns New → Contacted → Proposal sent → Negotiating → Booked / Lost. You change a lead's stage on its card.
- **Lead → event conversion:** one click turns a lead into a tentative event, copying over the requested date, location and budget. Clicking twice can't create a duplicate event.
- **Events:** title, date, venue, fee and status (Tentative / Confirmed / Completed / Cancelled), with the event's contracts and invoices on the same page.
- **Contracts:** status Draft → Sent → Signed / Void. The date sent and date signed are recorded automatically.
- **Invoices and payments:**
  - Record payments as they come in; the status (Sent → Partially paid → Paid) updates itself from the total paid.
  - Invoice numbers must be unique, and payments must be positive and can't go on a voided invoice.
  - An event can't be deleted once money has been recorded against it.
- **Today view and follow-ups:**
  - The admin home lists tasks that are overdue, due today, or due in the next 7 days.
  - Tasks are created automatically for:
    - a new inquiry, which gets a reply task due the next day
    - a lead that's been idle for 7 days
    - logistics 14 days before an event
    - a thank-you and testimonial request the day after an event
    - an overdue invoice
  - Each automatic task is created only once, and dismissing it keeps it gone.
- **Notes and activity:** leads, events and contacts each show a timeline of dated notes and completed tasks.
- **Contract drafts:**
  - When an independent booking is confirmed, the CRM drafts a speaking agreement from a fixed template (`Features/Contracts/Drafting/speaking-agreement.md`) and adds a "Review contract draft" task.
  - If an Anthropic API key is set, Claude tailors four sections (travel, AV, recording, cancellation) from the event's contract notes. Without a key, the standard clauses are used.
  - Claude receives only the date, venue, fee and contract notes, never names or contact details. Those are filled in on the server.
  - Drafting runs in the background, and failed or declined AI requests fall back to the standard clauses. Nothing is sent to a client automatically.
  - Sponsored engagements are skipped, because the sponsor provides the contract.
- **Compliance tracking:**
  - fair-market-value notes explaining how each fee was set
  - an Open Payments checkbox, which then requires the name of the reporting company
  - an Open Payments category per invoice (speaker fee, accredited CE, honoraria, travel and lodging, …)

### Data model

```mermaid
erDiagram
    Organization ||--o{ Contact : employs
    Contact ||--o{ Lead : submits
    Lead |o--o| Event : "converts to"
    Contact ||--o{ Event : "primary contact"
    Event ||--o{ Contract : has
    Event ||--o{ Invoice : bills
    Invoice ||--o{ Payment : receives
    Lead ||--o{ FollowUp : "follow-ups"
    Event ||--o{ FollowUp : "follow-ups"
    Contact ||--o{ Note : notes
    Lead ||--o{ Note : notes
    Event ||--o{ Note : notes
```

## Design decisions

- **The API defines the frontend's types.** The frontend's API types are generated from the API's OpenAPI document (`npm run gen:api`), so a backend change that breaks the frontend fails `tsc` instead of failing at runtime.
- **Code is organized by feature, not by layer.** Each area (Leads, Events, Invoices, …) keeps its request/response types, endpoints and rules in one folder. Data-transfer records keep the database models out of the API.
- **Enums are stored as strings.** Status values read clearly in Postgres and in API responses, instead of appearing as bare numbers.
- **Invoice status is calculated, not typed in.** `InvoiceStatusCalculator` sets Sent, Partially paid or Paid from the payments recorded. It never changes Draft or Void, which only the admin sets.
- **Money records are protected.** A database-level unique index enforces invoice numbers, payment rules are checked on the server, and an event with payments can't be deleted.
- **Automatic tasks without a scheduler.** The rules run each time the Today view loads, and a unique key per trigger stops repeats, so no background job is needed and serverless hosting stays an option. Dates follow the speaker's time zone (`Crm:TimeZone`), not the server's.
- **Errors are standard and visible.** The API returns RFC 9110 problem details, and the admin shows them on screen.

## Running locally

**Prerequisites:** .NET 11 SDK, Node 22+, Docker.

```bash
# 1. Start Postgres (port 5433) and Mailpit (UI on http://localhost:8025)
docker compose up -d

# 2. Create the admin account the API seeds on first run (stored outside the repo)
cd SpeakerSite
dotnet user-secrets set "Admin:Email" "you@example.com"
dotnet user-secrets set "Admin:Password" "choose-a-dev-password"

# Optional: enable AI-tailored contract drafts (otherwise drafts use the standard clauses)
dotnet user-secrets set "Anthropic:ApiKey" "<your Anthropic API key>"

# 3. Run the API on http://localhost:5263 (in Development it applies migrations and seeds the admin automatically)
dotnet run --launch-profile http

# 4. In another terminal, run the frontend on http://localhost:5173 (it forwards /api requests to the API)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 for the public site and http://localhost:5173/admin for the CRM.

**Useful commands**

```bash
npm run gen:api                         # regenerate the typed API client (API must be running)
dotnet test                             # backend tests
dotnet ef migrations add <Name> --project SpeakerSite
docker build -t speakersite .           # production image: API + built frontend
```

> **Port 5433 already in use?** If you have a local Postgres installed (for example via Homebrew) on the same port, point the app at Docker's database with `ConnectionStrings__Default=...;Port=<other port>` and change the port mapping in `docker-compose.yml`.

## Roadmap

- [x] **Phase 1:** domain foundation, cookie auth, protected admin area
- [x] **Phase 2:** contacts and organizations
- [x] **Phase 3:** leads pipeline and public inquiry form
- [x] **Phase 4:** events, contracts, invoices, payments and compliance tracking
- [x] **Phase 5:** follow-ups, automatic tasks, a "Today" view and a notes timeline
- [x] **AI contract drafts:** a contract drafted from the event details when a booking is confirmed, for review before it's sent
- [x] **Public site:** Home, About (the full story as a timeline), Talks (resilience; mental health and recovery; an unbranded healthcare and prevention talk), a media kit, and the booking form
- [ ] **Email:** auto-reply to inquiries, templated emails, and email history on each contact
- [ ] **Online contracts and payments:** e-signature and online invoice payment
- [ ] **Dashboard and reports:** pipeline value, booked revenue by month, lead sources, and an Open Payments export
- [x] **Deployment setup:** Cloudflare Workers and Containers, with Neon Postgres

## Deploying (natelandon.com on Cloudflare)

- **Website:** the React app is served as static assets by a Cloudflare Worker (`cloudflare/`).
- **Search engines:** `npm run build` writes each public page as finished HTML (`frontend/scripts/prerender.mjs`). Titles, descriptions and structured data are in `frontend/src/site/seo.ts`. For a new public page, add it there and to `frontend/public/sitemap.xml`; when a page's content changes, update its `lastmod`.
- **Photos:** after adding a JPG to `frontend/public/images`, run `node scripts/make-images.mjs` in `frontend/` to make the smaller copies.
- **API:** requests to `/api/*` go to the .NET API, which runs as a Cloudflare Container built from `SpeakerSite/Dockerfile.api` (API only, `basic` instance, sleeps after 15 idle minutes).
- **Database:** Postgres on Neon (`neon.ts`; `neon env pull` writes `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to `.env.local`). The app uses the pooled URL for traffic and the direct URL for the migrations it runs on startup (`Database:MigrateOnStartup`).
- **Logins:** keys are stored in the database, so restarts don't sign anyone out.

One-time setup (requires the Workers Paid plan):

```bash
cd cloudflare
npm install
npx wrangler login
npx wrangler secret put DATABASE_URL           # Neon pooled URL (from .env.local)
npx wrangler secret put DATABASE_URL_UNPOOLED  # Neon direct URL, for migrations
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put ANTHROPIC_API_KEY   # optional: AI-tailored contract drafts
```

Try the built website locally, through the Worker but without the API:

```bash
cd cloudflare && npm run build:frontend && npx wrangler dev --host localhost --enable-containers=false
```

Deploy (Docker must be running):

```bash
cd cloudflare && npm run deploy
```

## Project layout

```
SpeakerSite/            .NET 11 API
  Domain/               Entity models
  Data/                 Database context, seed data, migrations
  Features/<Area>/      Endpoints, data-transfer records and rules for each area
SpeakerSite.Tests/      xUnit tests
frontend/               React + Vite app
  src/routes/           TanStack file-based routes (public + /admin)
  src/api/              Generated schema + TanStack Query hooks
  src/components/       Forms, panels, shadcn/ui primitives
Dockerfile              Builds frontend + API into one runtime image
docker-compose.yml      Postgres + Mailpit for local development
```
