-- ServerPulse Initial Database Schema & Row Level Security (RLS)
-- PostgreSQL 17 / Supabase Managed Postgres

create extension if not exists "pgcrypto";

-- 1. Profiles (Admin & Viewer accounts synced from Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'admin' check (role in ('super_admin', 'admin', 'viewer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update own profile name"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. Monitors
create table if not exists public.monitors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  url text not null,
  protocol text not null default 'HTTPS' check (protocol in ('HTTP', 'HTTPS')),
  interval_sec integer not null default 30 check (interval_sec >= 15 and interval_sec <= 3600),
  expected_keyword text,
  keyword_matched boolean,
  public_on_status_page boolean not null default false,
  status text not null default 'up' check (status in ('up', 'degraded', 'down', 'paused')),
  uptime_24h numeric(5,2) not null default 100.00,
  uptime_30d numeric(5,2) not null default 100.00,
  avg_latency_ms integer not null default 0,
  last_status_code integer,
  last_checked_at timestamptz,
  ssl_days_remaining integer,
  ssl_issuer text,
  ssl_expires_at timestamptz,
  region text not null default 'ap-south-1',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_monitors_user_id on public.monitors(user_id);
create index if not exists idx_monitors_public_status on public.monitors(public_on_status_page) where public_on_status_page = true;

alter table public.monitors enable row level security;

create policy "Authenticated owners can select monitors"
  on public.monitors for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Public status page can select public monitors"
  on public.monitors for select
  to anon
  using (public_on_status_page = true);

create policy "Authenticated owners can insert monitors"
  on public.monitors for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Authenticated owners can update monitors"
  on public.monitors for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Authenticated owners can delete monitors"
  on public.monitors for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Probe Logs (Time-series HTTP/HTTPS & RTT results)
create table if not exists public.probe_logs (
  id bigint generated always as identity primary key,
  monitor_id uuid not null references public.monitors(id) on delete cascade,
  status_code integer,
  rtt_ms integer not null default 0,
  keyword_matched boolean,
  is_up boolean not null,
  error_message text,
  checked_at timestamptz not null default now()
);

create index if not exists idx_probe_logs_monitor_checked on public.probe_logs(monitor_id, checked_at desc);

alter table public.probe_logs enable row level security;

create policy "Owners can read probe logs"
  on public.probe_logs for select
  to authenticated
  using (
    exists (
      select 1 from public.monitors m
      where m.id = probe_logs.monitor_id
        and m.user_id = (select auth.uid())
    )
  );

-- 4. Incidents
create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  monitor_id uuid not null references public.monitors(id) on delete cascade,
  severity text not null default 'critical' check (severity in ('critical', 'warning', 'maintenance')),
  status text not null default 'ongoing' check (status in ('ongoing', 'resolved')),
  cause text not null,
  http_code integer,
  started_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_incidents_monitor_started on public.incidents(monitor_id, started_at desc);
create index if not exists idx_incidents_status on public.incidents(status);

alter table public.incidents enable row level security;

create policy "Owners can manage incidents"
  on public.incidents for all
  to authenticated
  using (
    exists (
      select 1 from public.monitors m
      where m.id = incidents.monitor_id
        and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.monitors m
      where m.id = incidents.monitor_id
        and m.user_id = (select auth.uid())
    )
  );

create policy "Anon can view incidents for public monitors"
  on public.incidents for select
  to anon
  using (
    exists (
      select 1 from public.monitors m
      where m.id = incidents.monitor_id
        and m.public_on_status_page = true
    )
  );

-- 5. Notification Channels (Resend, Telegram, Discord)
create table if not exists public.notification_channels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('Resend', 'Telegram', 'Discord')),
  name text not null,
  target_label text not null,
  enabled boolean not null default true,
  events text[] not null default array['Monitor Down', 'Monitor Recovered'],
  created_at timestamptz not null default now()
);

create index if not exists idx_channels_user_id on public.notification_channels(user_id);

alter table public.notification_channels enable row level security;

create policy "Owners can manage notification channels"
  on public.notification_channels for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 6. Notification Queue & Delivery Logs (Exponential Backoff + Dedup)
create table if not exists public.notification_queue (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid references public.incidents(id) on delete cascade,
  channel_id uuid references public.notification_channels(id) on delete set null,
  provider text not null check (provider in ('Resend', 'Telegram', 'Discord')),
  dedup_key text unique,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'retrying', 'delivered', 'failed')),
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  next_retry_at timestamptz not null default now(),
  latency_ms integer,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notification_queue_retry on public.notification_queue(status, next_retry_at)
  where status in ('pending', 'retrying');

alter table public.notification_queue enable row level security;

create policy "Owners can view notification queue logs"
  on public.notification_queue for select
  to authenticated
  using (
    exists (
      select 1 from public.incidents i
      join public.monitors m on m.id = i.monitor_id
      where i.id = notification_queue.incident_id
        and m.user_id = (select auth.uid())
    )
  );
