-- Aplicar apenas após reconciliar o histórico remoto e validar em ambiente de QA.
-- Uma única transação grava cota, sessão, histórico e progresso do perfil.
create or replace function public.complete_workout_atomic(
  p_session jsonb,
  p_expected_plan jsonb,
  p_completed_plan jsonb,
  p_streak integer,
  p_keep_streak boolean
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog, public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_session_id uuid;
  v_profile public.profiles%rowtype;
  v_session public.workout_sessions%rowtype;
  v_quota jsonb;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;
  if p_session is null or jsonb_typeof(p_session) <> 'object'
     or jsonb_typeof(p_session->'sets') is distinct from 'array'
     or jsonb_array_length(p_session->'sets') = 0
     or p_completed_plan is null or p_expected_plan is null
     or p_streak is null or p_keep_streak is null then
    raise exception 'INVALID_WORKOUT';
  end if;
  v_session_id := (p_session->>'id')::uuid;
  if v_session_id is null then
    raise exception 'INVALID_WORKOUT';
  end if;

  select * into v_profile from public.profiles
    where id = v_user_id for update;
  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  select * into v_session from public.workout_sessions
    where id = v_session_id and user_id = v_user_id;
  if found then
    if v_session.day_name is distinct from p_session->>'day_name'
       or v_session.sets is distinct from p_session->'sets'
       or v_session.xp is distinct from (p_session->>'xp')::integer
       or v_session.total_volume is distinct from (p_session->>'total_volume')::numeric
       or v_session.duration_sec is distinct from (p_session->>'duration_sec')::integer
       or v_session.finished_at is distinct from (p_session->>'finished_at')::timestamptz then
      raise exception 'WORKOUT_ID_CONFLICT';
    end if;
    return jsonb_build_object('session', to_jsonb(v_session), 'profile', to_jsonb(v_profile), 'duplicate', true);
  end if;

  if v_profile.active_plan is distinct from p_expected_plan then
    raise exception 'WORKOUT_PLAN_CHANGED';
  end if;

  v_quota := public.consume_quota('workout');
  if coalesce((v_quota->>'allowed')::boolean, false) is not true then
    raise exception '%', coalesce(v_quota->>'reason', 'WORKOUT_QUOTA_EXCEEDED');
  end if;

  insert into public.workout_sessions (id, user_id, email, day_name, sets, total_volume, xp, rpe, duration_sec, finished_at)
  values (
    v_session_id, v_user_id, v_profile.email, p_session->>'day_name', p_session->'sets',
    (p_session->>'total_volume')::numeric, (p_session->>'xp')::integer,
    nullif(p_session->>'rpe', '')::integer, (p_session->>'duration_sec')::integer,
    (p_session->>'finished_at')::timestamptz
  ) returning * into v_session;

  insert into public.exercise_history (user_id, session_id, exercise_name, weight, reps, rpe, performed_at)
  select v_user_id, v_session_id, item->>'exercise',
    coalesce((item->>'weight')::numeric, 0), coalesce((item->>'reps')::integer, 0),
    nullif(item->>'rpe', '')::integer, coalesce((item->>'at')::timestamptz, now())
  from jsonb_array_elements(p_session->'sets') as item;

  update public.profiles
    set active_plan = p_completed_plan,
        xp = xp + v_session.xp,
        streak = case when p_keep_streak then streak else p_streak end,
        updated_at = now(), last_active_at = now()
    where id = v_user_id
    returning * into v_profile;
  if not found then
    raise exception 'PROFILE_UPDATE_FAILED';
  end if;

  return jsonb_build_object('session', to_jsonb(v_session), 'profile', to_jsonb(v_profile), 'duplicate', false);
end;
$$;

revoke all on function public.complete_workout_atomic(jsonb, jsonb, jsonb, integer, boolean) from public, anon;
grant execute on function public.complete_workout_atomic(jsonb, jsonb, jsonb, integer, boolean) to authenticated;
