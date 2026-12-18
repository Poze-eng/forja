-- Admin accounts receive PRO+ usage limits without creating a paid subscription.
-- The allowlist is writable only by service_role and is intentionally separate
-- from profiles.role, which users can update through the current profile policy.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.admin_entitlement_allowlist (
  email text primary key check (email = lower(trim(email)))
);

revoke all on table private.admin_entitlement_allowlist from public, anon, authenticated;
grant select, insert, update, delete on table private.admin_entitlement_allowlist to service_role;

insert into private.admin_entitlement_allowlist (email)
values ('fitforja.app@gmail.com'), ('samaranunes2023@icloud.com')
on conflict (email) do nothing;

create or replace function private.has_admin_entitlements(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, private, auth
as $$
  select exists (
    select 1
    from auth.users u
    join private.admin_entitlement_allowlist a
      on lower(u.email) = a.email
    where u.id = p_user_id
  );
$$;

revoke all on function private.has_admin_entitlements(uuid) from public, anon, authenticated;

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
  v_is_admin boolean := false;
  v_tier text;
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

  v_is_admin := private.has_admin_entitlements(v_user_id);
  v_tier := case when v_is_admin then 'admin' else v_profile.tier end;
  v_quota := public.ensure_current_week_quota(v_user_id);

  if v_is_admin or v_profile.tier = 'pro_plus' then
    v_workouts_limit := 999;
    v_ai_generations_limit := 999;
    v_ai_chats_limit := 999;
  elsif v_profile.tier = 'pro' then
    v_workouts_limit := 999;
    v_ai_generations_limit := 2;
    v_ai_chats_limit := 20;
  end if;

  return jsonb_build_object(
    'tier', v_tier,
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
  v_is_admin boolean := false;
  v_tier text;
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

  v_is_admin := private.has_admin_entitlements(v_user_id);
  v_tier := case when v_is_admin then 'admin' else v_profile.tier end;
  v_quota := public.ensure_current_week_quota(v_user_id);

  if p_kind = 'workout' then
    v_limit := case when v_is_admin then 999 when v_profile.tier = 'free' then 4 else 999 end;
    v_used := v_quota.workouts_used;
    if v_used >= v_limit then
      v_reason := format('Limite semanal do plano %s atingido.', upper(v_tier));
      return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_tier, 'used', v_used, 'limit', v_limit, 'remaining', 0, 'reason', v_reason);
    end if;
    update public.usage_quotas set workouts_used = workouts_used + 1, updated_at = now() where user_id = v_user_id;
    v_used := v_used + 1;
  elsif p_kind = 'ai_generation' then
    v_limit := case when v_is_admin then 999 when v_profile.tier = 'free' then 0 when v_profile.tier = 'pro' then 2 else 999 end;
    v_used := v_quota.ai_generations_used;
    if v_used >= v_limit then
      v_reason := case when v_profile.tier = 'free' and not v_is_admin
        then 'Seu plano FREE nao inclui geracao de plano por IA.'
        else format('Limite semanal de IA do plano %s atingido.', upper(v_tier)) end;
      return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_tier, 'used', v_used, 'limit', v_limit, 'remaining', 0, 'reason', v_reason);
    end if;
    update public.usage_quotas set ai_generations_used = ai_generations_used + 1, updated_at = now() where user_id = v_user_id;
    v_used := v_used + 1;
  elsif p_kind = 'ai_chat' then
    v_limit := case when v_is_admin then 999 when v_profile.tier = 'free' then 0 when v_profile.tier = 'pro' then 20 else 999 end;
    v_used := v_quota.ai_chats_used;
    if v_used >= v_limit then
      v_reason := case when v_profile.tier = 'free' and not v_is_admin
        then 'Seu plano FREE nao inclui chat com IA.'
        else format('Limite diario/operacional de chat do plano %s atingido.', upper(v_tier)) end;
      return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_tier, 'used', v_used, 'limit', v_limit, 'remaining', 0, 'reason', v_reason);
    end if;
    update public.usage_quotas set ai_chats_used = ai_chats_used + 1, updated_at = now() where user_id = v_user_id;
    v_used := v_used + 1;
  else
    return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_tier, 'reason', 'Tipo de quota invalido.');
  end if;

  v_remaining := greatest(0, v_limit - v_used);
  return jsonb_build_object('allowed', true, 'kind', p_kind, 'tier', v_tier, 'used', v_used, 'limit', v_limit, 'remaining', v_remaining);
end;
$$;

revoke all on function public.ensure_current_week_quota(uuid) from public, anon, authenticated;
revoke all on function public.get_quota_status() from public, anon;
revoke all on function public.consume_quota(text) from public, anon;

grant execute on function public.get_quota_status() to authenticated;
grant execute on function public.consume_quota(text) to authenticated;
