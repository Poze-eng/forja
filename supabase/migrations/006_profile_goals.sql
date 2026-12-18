alter table public.profiles
  add column if not exists goals text[] not null default '{}';

update public.profiles
set goals = array[goal]
where coalesce(cardinality(goals), 0) = 0
  and nullif(trim(goal), '') is not null;
