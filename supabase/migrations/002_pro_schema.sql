-- FORJA - Migration 002: tabelas profissionais (progresso, metricas, billing, gamificacao)
-- Roda DEPOIS de 001_initial_schema.sql

-- 1) Estende profiles
alter table public.profiles
  add column if not exists onboarding_step int not null default 0,
  add column if not exists streak int not null default 0,
  add column if not exists age int,
  add column if not exists height_cm int,
  add column if not exists weight_kg numeric(5,2),
  add column if not exists active_plan jsonb,
  add column if not exists locale text default 'pt-BR',
  add column if not exists timezone text default 'America/Sao_Paulo',
  add column if not exists last_active_at timestamptz default now();

-- 2) Estende workout_sessions
alter table public.workout_sessions
  add column if not exists email text,
  add column if not exists rpe int check (rpe between 1 and 10),
  add column if not exists duration_sec int default 0;

-- 3) Historico granular por exercicio (necessario para progressive overload e 1RM)
create table if not exists public.exercise_history (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid references public.workout_sessions(id) on delete cascade,
  exercise_name text not null,
  weight numeric(6,2) not null default 0,
  reps int not null default 0,
  rpe int check (rpe between 1 and 10),
  estimated_1rm numeric(6,2) generated always as (
    case when reps > 0 and weight > 0 then weight * (1 + reps::numeric/30) else 0 end
  ) stored,
  performed_at timestamptz not null default now()
);

create index if not exists idx_exhist_user_exercise on public.exercise_history(user_id, exercise_name, performed_at desc);
create index if not exists idx_exhist_user_perf on public.exercise_history(user_id, performed_at desc);

-- 4) Medidas corporais
create table if not exists public.body_metrics (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  weight_kg numeric(5,2),
  body_fat_pct numeric(4,2),
  waist_cm numeric(5,2),
  chest_cm numeric(5,2),
  arm_cm numeric(5,2),
  thigh_cm numeric(5,2),
  note text,
  measured_at timestamptz not null default now()
);
create index if not exists idx_body_user_date on public.body_metrics(user_id, measured_at desc);

-- 5) Conquistas / badges
create table if not exists public.achievements (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  code text not null,  -- 'first_workout', 'week_streak_4', 'pr_supino', etc
  payload jsonb default '{}'::jsonb,
  unlocked_at timestamptz not null default now(),
  unique (user_id, code)
);

-- 6) Subscriptions (Stripe / RevenueCat)
create table if not exists public.subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('stripe', 'revenuecat', 'manual')),
  external_id text,            -- stripe customer id ou appstore txid
  product_id text,             -- 'forja_pro_monthly' etc
  tier text not null check (tier in ('free', 'pro', 'pro_plus')),
  status text not null check (status in ('active', 'past_due', 'canceled', 'trialing', 'paused')),
  current_period_end timestamptz,
  raw jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, external_id)
);
create index if not exists idx_subs_user on public.subscriptions(user_id, status);

-- 7) Eventos de analytics (opcional / leve)
create table if not exists public.analytics_events (
  id bigserial primary key,
  user_id uuid references public.profiles(id) on delete set null,
  event text not null,
  props jsonb default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);
create index if not exists idx_analytics_user_event on public.analytics_events(user_id, event, occurred_at desc);

-- 8) Quotas (uso semanal por usuario - para enforce real de free/pro)
create table if not exists public.usage_quotas (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  week_start date not null default date_trunc('week', now())::date,
  workouts_used int not null default 0,
  ai_generations_used int not null default 0,
  ai_chats_used int not null default 0,
  updated_at timestamptz not null default now()
);

-- 9) RLS para as novas tabelas
alter table public.exercise_history enable row level security;
alter table public.body_metrics      enable row level security;
alter table public.achievements      enable row level security;
alter table public.subscriptions     enable row level security;
alter table public.usage_quotas      enable row level security;
alter table public.analytics_events  enable row level security;

create policy "exhist own"   on public.exercise_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "body own"     on public.body_metrics     for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "achv own"     on public.achievements     for select using (auth.uid() = user_id);
create policy "subs own sel" on public.subscriptions    for select using (auth.uid() = user_id);
create policy "quota own"    on public.usage_quotas     for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "events own ins" on public.analytics_events for insert with check (auth.uid() = user_id or user_id is null);
create policy "events own sel" on public.analytics_events for select using (auth.uid() = user_id);

-- 10) Trigger: auto-cria profile no signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, tier) values (new.id, new.email, 'free')
  on conflict (id) do nothing;
  insert into public.usage_quotas (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- 11) Views uteis (relatorios pre-computados)
create or replace view public.v_user_weekly as
select
  p.id as user_id,
  date_trunc('week', s.finished_at)::date as week_start,
  count(*) as sessions,
  coalesce(sum(s.total_volume), 0) as volume,
  coalesce(sum(s.xp), 0) as xp_gained
from public.profiles p
left join public.workout_sessions s on s.user_id = p.id
group by p.id, date_trunc('week', s.finished_at)::date;

create or replace view public.v_exercise_prs as
select user_id, exercise_name,
  max(weight) as max_weight,
  max(estimated_1rm) as best_1rm,
  max(performed_at) as last_done
from public.exercise_history
group by user_id, exercise_name;

-- 12) Funcao: reset semanal de quotas (chame via cron / Edge Function agendada)
create or replace function public.reset_weekly_quotas()
returns void language sql as $$
  update public.usage_quotas
     set workouts_used = 0,
         ai_generations_used = 0,
         ai_chats_used = 0,
         week_start = date_trunc('week', now())::date,
         updated_at = now()
   where week_start < date_trunc('week', now())::date;
$$;
