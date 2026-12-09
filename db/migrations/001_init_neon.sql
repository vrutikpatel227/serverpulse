-- ServerPulse Standalone PostgreSQL Schema (Neon Serverless Postgres)
-- Run this once in Neon SQL Editor or via psql: psql "$DATABASE_URL" -f db/migrations/001_init_neon.sql

create extension if not exists "pgcrypto";

-- 1. Admin & Viewer Users (Email + Password only, strictly no OAuth)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null default '',
  password_hash text not null,
  role text not null default 'admin' check (role in ('super_admin', 'admin', 'viewer')),
  reset_token text,
  reset_token_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Monitors
create table if not exists monitors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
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
  last_status_code integer default 200,
  last_checked_at timestamptz,
  ssl_days_remaining integer,
  ssl_issuer text,
  ssl_expires_at timestamptz,
  region text not null default 'ap-south-1',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_monitors_public_status on monitors(public_on_status_page) where public_on_status_page = true;

-- 3. Probe Logs (Time-series HTTP/HTTPS & RTT results)
create table if not exists probe_logs (
  id bigint generated always as identity primary key,
  monitor_id uuid not null references monitors(id) on delete cascade,
  status_code integer,
  rtt_ms integer not null default 0,
  keyword_matched boolean,
  is_up boolean not null,
  error_message text,
  checked_at timestamptz not null default now()
);

create index if not exists idx_probe_logs_monitor_checked on probe_logs(monitor_id, checked_at desc);

-- 4. Incidents
create table if not exists incidents (
  id uuid primary key default gen_random_uuid(),
  monitor_id uuid not null references monitors(id) on delete cascade,
  severity text not null default 'critical' check (severity in ('critical', 'warning', 'maintenance')),
  status text not null default 'ongoing' check (status in ('ongoing', 'resolved')),
  cause text not null,
  http_code integer,
  started_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_incidents_monitor_started on incidents(monitor_id, started_at desc);
create index if not exists idx_incidents_status on incidents(status);

-- 5. Notification Channels
create table if not exists notification_channels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  provider text not null check (provider in ('Resend', 'Telegram', 'Discord')),
  name text not null,
  target_label text not null,
  enabled boolean not null default true,
  events text[] not null default array['Monitor Down', 'Monitor Recovered'],
  created_at timestamptz not null default now()
);

-- 6. Notification Queue & Delivery Logs (Exponential Backoff + Dedup)
create table if not exists notification_queue (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid references incidents(id) on delete cascade,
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

create index if not exists idx_notification_queue_retry on notification_queue(status, next_retry_at)
  where status in ('pending', 'retrying');
