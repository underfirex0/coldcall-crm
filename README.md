# ColdCall CRM

A cold-calling CRM built to run a call floor: work a prioritized queue, log every
call outcome, track the pipeline from first contact to a booked meeting, and see
which industries convert best. Built with Next.js (App Router), Supabase
(Postgres + Auth + RLS), and Tailwind.

## Stack

- **Next.js 14** (App Router, Server Components) — deploy to **Vercel**
- **Supabase** — Postgres database, Auth, Row Level Security
- **Tailwind CSS** — styling
- **Recharts** — analytics charts

## 1. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the SQL Editor and paste the entire contents of `supabase/schema.sql`, then run it.
   This creates every table, enum, index, RLS policy, and view the app needs.
3. Go to **Authentication → Users** and manually create your team's accounts
   (email + password), or enable email sign-ups. Every new user automatically
   gets a `profiles` row with role `rep` — promote yourself to `admin` with:
   ```sql
   update profiles set role = 'admin' where id = 'YOUR-USER-UUID';
   ```
4. Copy your project URL and anon key from **Settings → API**.

## 2. Configure the app

```bash
cp .env.example .env.local
# fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
```

## 3. Import your leads

`scripts/leads.csv` already contains your 2,731 cleaned, deduplicated leads from
the original 8 spreadsheets (Private schools, Autoparts, Training centers,
Language schools, Car rental, GYM, Law firms, Real Estate — all Casablanca).

Add your **service role key** (Settings → API → `service_role`, keep secret) to
`.env.local` as `SUPABASE_SERVICE_ROLE_KEY`, then:

```bash
npm install
npm run seed
```

This upserts every row into the `companies` table with status `not_contacted`
(or `missing_phone` for the ~480 rows with no number on file).

## 4. Run locally

```bash
npm run dev
```

Visit `http://localhost:3000`, sign in with an account you created in step 1.

## 5. Deploy

1. Push this folder to a GitHub repo.
2. Import the repo in [Vercel](https://vercel.com/new).
3. Add the two `NEXT_PUBLIC_*` environment variables from `.env.local` in the
   Vercel project settings (do **not** add the service role key — it's only
   used locally by the seed script, never by the deployed app).
4. Deploy. Vercel builds and hosts the Next.js app; Supabase remains your
   database and auth provider.

## Project structure

```
src/app/(app)/dashboard    Today's priorities, KPIs, call queue, overdue follow-ups
src/app/(app)/calls        Call workspace — the power-dial screen reps live in
src/app/(app)/pipeline     Kanban board, drag cards between stages
src/app/(app)/leads        Full searchable/filterable leads table
src/app/(app)/analytics    Funnel, conversion by industry, rep leaderboard
src/app/(app)/calendar     Follow-up / callback agenda
src/app/(app)/scripts      Per-industry call scripts + objection handling
src/app/(app)/settings     Team, industries, status pipeline reference
supabase/schema.sql        Full DB schema, enums, RLS policies, views
scripts/seed.ts            One-time CSV → Supabase import
```

## Data model

- **companies** — the lead/account record (name, industry, phone, status, priority, assignment)
- **activities** — immutable call log: every attempt, outcome, duration, notes — this is what analytics is built on
- **tasks** — scheduled follow-ups/callbacks, created automatically when a rep logs "Callback scheduled"
- **deals** — the actual CRM/ERP proposal once a meeting is booked (value, stage, close date)
- **call_scripts** — per-industry opening/pitch/objection content shown in the call workspace
- **profiles** — team members (admin / manager / rep), auto-created on signup

## Status pipeline

```
not_contacted → to_call_back / no_answer / busy_line → callback_scheduled
             → meeting_booked → proposal_sent → negotiation → won_client

dead ends:    wrong_number · not_interested · do_not_call · lost
data flag:    missing_phone (needs enrichment before it can be called)
```

## Next steps worth building

- Settings UI to edit industries / reassign leads in bulk (currently DB-only)
- Script editor UI (currently a read view over `call_scripts`)
- WhatsApp Business API integration alongside phone calls
- Lead enrichment pass to fill in the ~480 leads missing phone numbers
- Multi-city support (schema already has `city` as a first-class filterable field)
