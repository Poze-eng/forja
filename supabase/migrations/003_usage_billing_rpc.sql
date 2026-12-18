-- FORJA - Migration 003: quota enforcement + status helpers
-- Rode depois de 002_pro_schema.sql

create or replace function public.ensure_current_week_quota(p_user_id uuid)
returns public.usage_quotas
language plpgsql
security definer
set search_path = public
as $$
declare
  v_week date := date_trunc('week', now())::date;
  v_row public.usage_quotas;
begin
  insert into public.usage_quotas (user_id, week_start)
  values (p_user_id, v_week)
  on conflict (user_id) do nothing;

  update public.usage_quotas
     set workouts_used = case when week_start < v_week then 0 else workouts_used end,
         ai_generations_used = case when week_start < v_week then 0 else ai_generations_used end,
         ai_chats_used = case when week_start < v_week then 0 else ai_chats_used end,
         week_start = case when week_start < v_week then v_week else week_start end,
         updated_at = now()
   where user_id = p_user_id;

  select * into v_row from public.usage_quotas where user_id = p_user_id;
  return v_row;
end;
$$;

grant execute on function public.ensure_current_week_quota(uuid) to authenticated;

create or replace function public.get_quota_status()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles;
  v_quota public.usage_quotas;
  v_workouts_limit int := 4;
  v_ai_generations_limit int := 0;
  v_ai_chats_limit int := 0;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select * into v_profile from public.profiles where id = v_user_id;
  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  v_quota := public.ensure_current_week_quota(v_user_id);

  if v_profile.tier = 'pro' then
    v_workouts_limit := 999;
    v_ai_generations_limit := 2;
    v_ai_chats_limit := 20;
  elsif v_profile.tier = 'pro_plus' then
    v_workouts_limit := 999;
    v_ai_generations_limit := 999;
    v_ai_chats_limit := 999;
  end if;

  return jsonb_build_object(
    'tier', v_profile.tier,
    'weekStart', v_quota.week_start,
    'workoutsUsed', v_quota.workouts_used,
    'workoutsLimit', v_workouts_limit,
    'workoutsRemaining', greatest(0, v_workouts_limit - v_quota.workouts_used),
    'aiGenerationsUsed', v_quota.ai_generations_used,
    'aiGenerationsLimit', v_ai_generations_limit,
    'aiGenerationsRemaining', greatest(0, v_ai_generations_limit - v_quota.ai_generations_used),
    'aiChatsUsed', v_quota.ai_chats_used,
    'aiChatsLimit', v_ai_chats_limit
  );
end;
$$;

grant execute on function public.get_quota_status() to authenticated;

create or replace function public.consume_quota(p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles;
  v_quota public.usage_quotas;
  v_limit int := 0;
  v_used int := 0;
  v_remaining int := 0;
  v_reason text := null;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select * into v_profile from public.profiles where id = v_user_id;
  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  v_quota := public.ensure_current_week_quota(v_user_id);

  if p_kind = 'workout' then
    v_limit := case v_profile.tier when 'free' then 4 when 'pro' then 999 else 999 end;
    v_used := v_quota.workouts_used;
    if v_used >= v_limit then
      v_reason := format('Limite semanal do plano %s atingido.', upper(v_profile.tier));
      return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_profile.tier, 'used', v_used, 'limit', v_limit, 'remaining', 0, 'reason', v_reason);
    end if;
    update public.usage_quotas set workouts_used = workouts_used + 1, updated_at = now() where user_id = v_user_id;
    v_used := v_used + 1;
  elsif p_kind = 'ai_generation' then
    v_limit := case v_profile.tier when 'free' then 0 when 'pro' then 2 else 999 end;
    v_used := v_quota.ai_generations_used;
    if v_used >= v_limit then
      v_reason := case when v_profile.tier = 'free'
        then 'Seu plano FREE nao inclui geracao de plano por IA.'
        else format('Limite semanal de IA do plano %s atingido.', upper(v_profile.tier)) end;
      return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_profile.tier, 'used', v_used, 'limit', v_limit, 'remaining', 0, 'reason', v_reason);
    end if;
    update public.usage_quotas set ai_generations_used = ai_generations_used + 1, updated_at = now() where user_id = v_user_id;
    v_used := v_used + 1;
  elsif p_kind = 'ai_chat' then
    v_limit := case v_profile.tier when 'free' then 0 when 'pro' then 20 else 999 end;
    v_used := v_quota.ai_chats_used;
    if v_used >= v_limit then
      v_reason := case when v_profile.tier = 'free'
        then 'Seu plano FREE nao inclui chat com IA.'
        else format('Limite diario/operacional de chat do plano %s atingido.', upper(v_profile.tier)) end;
      return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_profile.tier, 'used', v_used, 'limit', v_limit, 'remaining', 0, 'reason', v_reason);
    end if;
    update public.usage_quotas set ai_chats_used = ai_chats_used + 1, updated_at = now() where user_id = v_user_id;
    v_used := v_used + 1;
  else
    return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_profile.tier, 'reason', 'Tipo de quota invalido.');
  end if;

  v_remaining := greatest(0, v_limit - v_used);
  return jsonb_build_object('allowed', true, 'kind', p_kind, 'tier', v_profile.tier, 'used', v_used, 'limit', v_limit, 'remaining', v_remaining);
end;
$$;

grant execute on function public.consume_quota(text) to authenticated;
