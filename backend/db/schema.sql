-- CarbonOS — Supabase schema
-- Run this in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
--
-- RLS is DISABLED on these tables so the publishable (anon) key can read/write.
-- For production you'd instead use the service_role key and keep RLS on with
-- policies. Fine for a trusted hackathon backend.

-- ---------------------------------------------------------------------------
-- AI Usage Metrics: one row per AI request
-- ---------------------------------------------------------------------------
create table if not exists usage_metrics (
    metric_id       uuid primary key default gen_random_uuid(),
    timestamp       timestamptz,
    developer_id    text,
    developer_name  text,
    team            text,
    model           text,
    provider        text,
    endpoint        text,
    use_case        text,
    tokens_in       integer default 0,
    tokens_out      integer default 0,
    tokens_total    integer default 0,
    energy_kwh      double precision default 0,
    estimated_co2e  double precision default 0, 
    cost_usd        double precision default 0,
    api_key_id      text,
    source          text,  
    created_at      timestamptz default now()
);

create index if not exists idx_usage_team on usage_metrics (team);
create index if not exists idx_usage_dev  on usage_metrics (developer_id);

-- ---------------------------------------------------------------------------
-- Carbon Budgets: per-team budget + enforcement mode
-- ---------------------------------------------------------------------------
create table if not exists team_budgets (
    budget_id        uuid primary key default gen_random_uuid(),
    team             text unique,
    budget_kg        double precision,
    mode             text default 'soft',        -- soft | hard | advisory
    warning_threshold integer default 80          -- percent
);

-- ---------------------------------------------------------------------------
-- Users: login + role (Admin / Manager / Developer) with manager hierarchy
-- ---------------------------------------------------------------------------
create table if not exists users (
    user_id     uuid primary key default gen_random_uuid(),
    email       text unique,
    name        text,
    role        text default 'developer',        -- admin | manager | developer
    team        text,
    manager_id  uuid references users(user_id),
    created_at  timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Disable RLS so the publishable key works
-- ---------------------------------------------------------------------------
alter table usage_metrics disable row level security;
alter table team_budgets  disable row level security;
alter table users         disable row level security;

-- ---------------------------------------------------------------------------
-- Seed budgets
-- ---------------------------------------------------------------------------
insert into team_budgets (team, budget_kg, mode) values
    ('ML Engineering', 12.0, 'soft'),
    ('Frontend',        1.2, 'soft'),
    ('Backend',         0.5, 'hard'),
    ('Data',            0.3, 'advisory')
on conflict (team) do nothing;

-- ---------------------------------------------------------------------------
-- Seed users
-- ---------------------------------------------------------------------------
insert into users (email, name, role, team) values
    ('admin@carbonos.io', 'Admin', 'admin',     'Platform'),
    ('jess@carbonos.io',  'Jess',  'developer', 'Backend')
on conflict (email) do nothing;
