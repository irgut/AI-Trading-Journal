-- Launch polish: profiles + waitlist (existing projects)

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  trading_goal text,
  experience_level text,
  skipped_north_star boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  created_at timestamptz not null default now()
);

create index if not exists waitlist_entries_email_idx
  on public.waitlist_entries (email);

create index if not exists waitlist_entries_user_idx
  on public.waitlist_entries (user_id, created_at desc);

alter table public.user_profiles enable row level security;
alter table public.waitlist_entries enable row level security;

create policy "Users read own profile"
  on public.user_profiles for select
  using (auth.uid() = user_id);

create policy "Users upsert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = user_id);

create policy "Users update own profile"
  on public.user_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users insert own waitlist row"
  on public.waitlist_entries for insert
  with check (auth.uid() = user_id);

create policy "Users read own waitlist rows"
  on public.waitlist_entries for select
  using (auth.uid() = user_id);
