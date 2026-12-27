alter table public.profiles
  add column if not exists experience_time text,
  add column if not exists session_mins integer,
  add column if not exists preferred_time text,
  add column if not exists limitations text,
  add column if not exists sports text[] not null default '{}',
  add column if not exists preferences text;