create extension if not exists "uuid-ossp";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  tier text not null default 'free' check (tier in ('free', 'pro', 'pro_plus')),
  goal text,
  level text,
  sex text,
  days_per_week int,
  equipment text,
  injuries text,
  xp int not null default 0,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workout_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  source text not null default 'local_engine',
  is_active boolean not null default true,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workout_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_name text not null,
  total_volume numeric(12,2) not null default 0,
  xp int not null default 0,
  sets jsonb not null default '[]'::jsonb,
  finished_at timestamptz not null default now()
);

create table if not exists public.feedback_entries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  score int not null check (score between 1 and 5),
  liked text not null,
  blocked text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.workout_plans enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.feedback_entries enable row level security;

create policy "profiles own select" on public.profiles for select using (auth.uid() = id);
create policy "profiles own insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles own update" on public.profiles for update using (auth.uid() = id);

create policy "plans own all" on public.workout_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "sessions own all" on public.workout_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "feedback own all" on public.feedback_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists idx_workout_sessions_user_finished on public.workout_sessions(user_id, finished_at desc);
create index if not exists idx_feedback_user_created on public.feedback_entries(user_id, created_at desc);
