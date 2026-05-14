-- Phase 3: session grouping, confidence, monetization telemetry (run in Supabase SQL editor)

alter table public.trades
  add column if not exists confidence_score integer;

alter table public.trades
  add column if not exists session_id uuid;

create index if not exists trades_session_id_idx
  on public.trades (session_id);

create index if not exists trades_user_session_idx
  on public.trades (user_id, session_id);

create table if not exists public.pro_upgrade_clicks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists pro_upgrade_clicks_user_idx
  on public.pro_upgrade_clicks (user_id, created_at desc);

alter table public.pro_upgrade_clicks enable row level security;

create policy "Users insert own upgrade clicks"
  on public.pro_upgrade_clicks for insert
  with check (auth.uid() = user_id);

create policy "Users select own upgrade clicks"
  on public.pro_upgrade_clicks for select
  using (auth.uid() = user_id);
