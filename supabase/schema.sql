-- =====================================================================
-- Cold-Call CRM — Supabase schema
-- Run this once in the Supabase SQL editor on a fresh project.
-- Safe to re-run: uses IF NOT EXISTS / DROP ... IF EXISTS guards.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- ENUMS
-- ---------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('admin', 'manager', 'rep');
exception when duplicate_object then null; end $$;

do $$ begin
  create type lead_status as enum (
    'not_contacted',
    'to_call_back',
    'no_answer',
    'busy_line',
    'callback_scheduled',
    'meeting_booked',
    'proposal_sent',
    'negotiation',
    'won_client',
    'wrong_number',
    'not_interested',
    'do_not_call',
    'lost',
    'missing_phone'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type lead_priority as enum ('high', 'medium', 'low');
exception when duplicate_object then null; end $$;

do $$ begin
  create type activity_type as enum ('call', 'whatsapp', 'email', 'meeting', 'note');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_status as enum ('pending', 'done', 'skipped');
exception when duplicate_object then null; end $$;

do $$ begin
  create type deal_stage as enum ('proposal_sent', 'negotiation', 'won', 'lost');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- PROFILES  (1:1 with auth.users)
-- ---------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role user_role not null default 'rep',
  avatar_url text,
  created_at timestamptz not null default now()
);

-- auto-create a profile row whenever a new auth user signs up
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'rep');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ---------------------------------------------------------------------
-- INDUSTRIES  (seeded from the original lead sheets, editable in Settings)
-- ---------------------------------------------------------------------
create table if not exists industries (
  id serial primary key,
  name text unique not null
);

insert into industries (name) values
  ('Private school'), ('Autoparts'), ('Training Centers'), ('Language Schools'),
  ('Car rental'), ('GYM'), ('Law firms'), ('Real Estate')
on conflict (name) do nothing;

-- ---------------------------------------------------------------------
-- COMPANIES  (the lead / account record)
-- ---------------------------------------------------------------------
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry_id int references industries (id),
  category text,
  phone text,
  website text,
  address text,
  city text default 'Casablanca',
  status lead_status not null default 'not_contacted',
  priority lead_priority not null default 'medium',
  assigned_to uuid references profiles (id),
  notes text,
  source_sheet text,
  last_contact_at timestamptz,
  next_follow_up_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists companies_status_idx on companies (status);
create index if not exists companies_priority_idx on companies (priority);
create index if not exists companies_assigned_idx on companies (assigned_to);
create index if not exists companies_industry_idx on companies (industry_id);
create index if not exists companies_next_follow_up_idx on companies (next_follow_up_at);

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists companies_set_updated_at on companies;
create trigger companies_set_updated_at
  before update on companies
  for each row execute procedure set_updated_at();

-- ---------------------------------------------------------------------
-- CONTACTS  (people at a company — optional, company can have several)
-- ---------------------------------------------------------------------
create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  full_name text,
  role_title text,
  phone text,
  email text,
  created_at timestamptz not null default now()
);

create index if not exists contacts_company_idx on contacts (company_id);

-- ---------------------------------------------------------------------
-- ACTIVITIES  (the call log / history — every touchpoint, immutable)
-- ---------------------------------------------------------------------
create table if not exists activities (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  user_id uuid references profiles (id),
  type activity_type not null default 'call',
  outcome lead_status,
  duration_seconds int,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists activities_company_idx on activities (company_id);
create index if not exists activities_created_idx on activities (created_at desc);

-- ---------------------------------------------------------------------
-- TASKS  (follow-ups / callbacks / meetings to do)
-- ---------------------------------------------------------------------
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  assigned_to uuid references profiles (id),
  title text not null,
  due_at timestamptz not null,
  status task_status not null default 'pending',
  created_at timestamptz not null default now()
);

create index if not exists tasks_due_idx on tasks (due_at);
create index if not exists tasks_assigned_idx on tasks (assigned_to);

-- ---------------------------------------------------------------------
-- DEALS  (the CRM/ERP proposal itself, once a meeting is booked)
-- ---------------------------------------------------------------------
create table if not exists deals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  stage deal_stage not null default 'proposal_sent',
  value numeric(12, 2),
  currency text not null default 'MAD',
  expected_close_date date,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create index if not exists deals_company_idx on deals (company_id);

-- ---------------------------------------------------------------------
-- CALL SCRIPTS  (per-industry scripts + objection handling)
-- ---------------------------------------------------------------------
create table if not exists call_scripts (
  id uuid primary key default gen_random_uuid(),
  industry_id int references industries (id),
  title text not null,
  opening text,
  pitch text,
  objections jsonb default '[]'::jsonb, -- [{ "objection": "...", "response": "..." }]
  created_at timestamptz not null default now()
);

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table profiles enable row level security;
alter table companies enable row level security;
alter table contacts enable row level security;
alter table activities enable row level security;
alter table tasks enable row level security;
alter table deals enable row level security;
alter table call_scripts enable row level security;
alter table industries enable row level security;

-- helper: is the current user admin or manager?
create or replace function is_manager_or_admin()
returns boolean as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('admin', 'manager')
  );
$$ language sql stable security definer;

-- profiles: everyone signed in can read all profiles (small internal team);
-- users can only update their own row.
drop policy if exists "profiles_select_all" on profiles;
create policy "profiles_select_all" on profiles for select to authenticated using (true);

drop policy if exists "profiles_update_self" on profiles;
create policy "profiles_update_self" on profiles for update to authenticated
  using (id = auth.uid());

-- industries: readable by all, writable by admin/manager only
drop policy if exists "industries_select_all" on industries;
create policy "industries_select_all" on industries for select to authenticated using (true);

drop policy if exists "industries_write_admin" on industries;
create policy "industries_write_admin" on industries for all to authenticated
  using (is_manager_or_admin()) with check (is_manager_or_admin());

-- companies: everyone can read all leads (so managers see everything and
-- unassigned leads are visible to be claimed). Reps can update only their
-- own assigned leads (or claim an unassigned one); managers/admin can update any.
drop policy if exists "companies_select_all" on companies;
create policy "companies_select_all" on companies for select to authenticated using (true);

drop policy if exists "companies_insert_all" on companies;
create policy "companies_insert_all" on companies for insert to authenticated with check (true);

drop policy if exists "companies_update_own_or_manager" on companies;
create policy "companies_update_own_or_manager" on companies for update to authenticated
  using (assigned_to = auth.uid() or assigned_to is null or is_manager_or_admin())
  with check (true);

drop policy if exists "companies_delete_manager" on companies;
create policy "companies_delete_manager" on companies for delete to authenticated
  using (is_manager_or_admin());

-- contacts: follow the parent company's visibility (read all, write all — internal tool)
drop policy if exists "contacts_all" on contacts;
create policy "contacts_all" on contacts for all to authenticated using (true) with check (true);

-- activities: append-only call log. Everyone reads all (for analytics);
-- any authenticated user can insert; nobody updates/deletes (immutable history).
drop policy if exists "activities_select_all" on activities;
create policy "activities_select_all" on activities for select to authenticated using (true);

drop policy if exists "activities_insert_all" on activities;
create policy "activities_insert_all" on activities for insert to authenticated with check (true);

-- tasks: read all, write all (small team); could be tightened to assignee later
drop policy if exists "tasks_all" on tasks;
create policy "tasks_all" on tasks for all to authenticated using (true) with check (true);

-- deals: read all, write all
drop policy if exists "deals_all" on deals;
create policy "deals_all" on deals for all to authenticated using (true) with check (true);

-- call scripts: read all, write admin/manager
drop policy if exists "scripts_select_all" on call_scripts;
create policy "scripts_select_all" on call_scripts for select to authenticated using (true);

drop policy if exists "scripts_write_admin" on call_scripts;
create policy "scripts_write_admin" on call_scripts for all to authenticated
  using (is_manager_or_admin()) with check (is_manager_or_admin());

-- =====================================================================
-- VIEWS  (used by the dashboard / analytics pages)
-- =====================================================================
create or replace view v_funnel_counts as
select status, count(*) as count
from companies
group by status;

create or replace view v_daily_activity as
select
  date_trunc('day', created_at) as day,
  count(*) filter (where type = 'call') as calls,
  count(*) filter (where outcome = 'meeting_booked') as meetings_booked
from activities
group by 1
order by 1 desc;

create or replace view v_rep_performance as
select
  p.id as rep_id,
  p.full_name,
  count(a.id) as total_calls,
  count(a.id) filter (where a.outcome = 'meeting_booked') as meetings_booked,
  count(distinct a.company_id) filter (where a.outcome = 'meeting_booked') as unique_meetings
from profiles p
left join activities a on a.user_id = p.id
group by p.id, p.full_name;

-- =====================================================================
-- Done. Next: run `npm run seed` from the app with your service role key
-- set in .env.local to import CRM_Leads_Master.xlsx (exported as CSV).
-- =====================================================================
