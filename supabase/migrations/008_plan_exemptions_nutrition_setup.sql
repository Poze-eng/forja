alter table public.profiles
  add column if not exists nutrition_focus text
    check (nutrition_focus is null or nutrition_focus in ('gain-mass', 'fat-loss', 'all')),
  add column if not exists nutrition_setup_completed boolean not null default false;

create or replace function public.current_profile_tier_matches(p_tier text)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.tier = p_tier
  );
$$;

revoke all on function public.current_profile_tier_matches(text) from public, anon;
grant execute on function public.current_profile_tier_matches(text) to authenticated;

drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own update" on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id and public.current_profile_tier_matches(tier));

drop policy if exists "profiles own insert" on public.profiles;
create policy "profiles own insert" on public.profiles
  for insert
  with check (auth.uid() = id and tier = 'free');

create table if not exists public.plan_exemptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.plan_exemptions enable row level security;
revoke all on table public.plan_exemptions from public, anon, authenticated;
grant select, insert, update, delete on table public.plan_exemptions to service_role;

create or replace function private.has_plan_exemption(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.plan_exemptions e
    where e.user_id = p_user_id
  );
$$;

revoke all on function private.has_plan_exemption(uuid) from public, anon, authenticated;

create or replace function public.admin_set_plan_exemption(p_user_id uuid, p_enabled boolean, p_granted_by uuid)
returns void
language plpgsql
security definer
set search_path = public, private, auth
as $$
declare
  v_email text;
begin
  if p_user_id is null then
    raise exception 'INVALID_USER';
  end if;

  select lower(trim(email)) into v_email
  from public.profiles
  where id = p_user_id;

  if not found then
    raise exception 'USER_NOT_FOUND';
  end if;

  if exists (
    select 1 from private.admin_entitlement_allowlist a
    where a.email = v_email
  ) then
    raise exception 'ADMIN_ACCOUNT_PROTECTED';
  end if;

  if p_enabled then
    insert into public.plan_exemptions (user_id, granted_by)
    values (p_user_id, p_granted_by)
    on conflict (user_id) do nothing;
    update public.profiles set tier = 'free' where id = p_user_id;
  else
    delete from public.plan_exemptions where user_id = p_user_id;
    update public.profiles set tier = 'free' where id = p_user_id;
  end if;
end;
$$;

revoke all on function public.admin_set_plan_exemption(uuid, boolean, uuid) from public, anon, authenticated;
grant execute on function public.admin_set_plan_exemption(uuid, boolean, uuid) to service_role;

create or replace function public.get_quota_status()
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles;
  v_quota public.usage_quotas;
  v_is_admin boolean := false;
  v_is_exempt boolean := false;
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
  v_is_exempt := private.has_plan_exemption(v_user_id);
  v_tier := case when v_is_admin then 'admin' else v_profile.tier end;
  v_quota := public.ensure_current_week_quota(v_user_id);

  if v_is_admin or v_is_exempt or v_profile.tier = 'pro_plus' then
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
    'isExempt', v_is_exempt,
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

revoke all on function public.get_quota_status() from public, anon;
grant execute on function public.get_quota_status() to authenticated;

create or replace function public.consume_quota(p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_profile public.profiles;
  v_quota public.usage_quotas;
  v_is_admin boolean := false;
  v_is_exempt boolean := false;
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
  v_is_exempt := private.has_plan_exemption(v_user_id);
  v_tier := case when v_is_admin then 'admin' else v_profile.tier end;
  v_quota := public.ensure_current_week_quota(v_user_id);

  if p_kind = 'workout' then
    v_limit := case when v_is_admin or v_is_exempt or v_profile.tier <> 'free' then 999 else 4 end;
    v_used := v_quota.workouts_used;
    if v_used >= v_limit then
      v_reason := format('Limite semanal do plano %s atingido.', upper(v_tier));
      return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_tier, 'isExempt', v_is_exempt, 'used', v_used, 'limit', v_limit, 'remaining', 0, 'reason', v_reason);
    end if;
    update public.usage_quotas set workouts_used = workouts_used + 1, updated_at = now() where user_id = v_user_id;
    v_used := v_used + 1;
  elsif p_kind = 'ai_generation' then
    v_limit := case when v_is_admin or v_is_exempt or v_profile.tier = 'pro_plus' then 999 when v_profile.tier = 'pro' then 2 else 0 end;
    v_used := v_quota.ai_generations_used;
    if v_used >= v_limit then
      v_reason := case when v_profile.tier = 'free' and not v_is_admin and not v_is_exempt
        then 'Seu plano FREE nao inclui geracao de plano por IA.'
        else format('Limite semanal de IA do plano %s atingido.', upper(v_tier)) end;
      return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_tier, 'isExempt', v_is_exempt, 'used', v_used, 'limit', v_limit, 'remaining', 0, 'reason', v_reason);
    end if;
    update public.usage_quotas set ai_generations_used = ai_generations_used + 1, updated_at = now() where user_id = v_user_id;
    v_used := v_used + 1;
  elsif p_kind = 'ai_chat' then
    v_limit := case when v_is_admin or v_is_exempt or v_profile.tier = 'pro_plus' then 999 when v_profile.tier = 'pro' then 20 else 0 end;
    v_used := v_quota.ai_chats_used;
    if v_used >= v_limit then
      v_reason := case when v_profile.tier = 'free' and not v_is_admin and not v_is_exempt
        then 'Seu plano FREE nao inclui chat com IA.'
        else format('Limite diario/operacional de chat do plano %s atingido.', upper(v_tier)) end;
      return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_tier, 'isExempt', v_is_exempt, 'used', v_used, 'limit', v_limit, 'remaining', 0, 'reason', v_reason);
    end if;
    update public.usage_quotas set ai_chats_used = ai_chats_used + 1, updated_at = now() where user_id = v_user_id;
    v_used := v_used + 1;
  else
    return jsonb_build_object('allowed', false, 'kind', p_kind, 'tier', v_tier, 'isExempt', v_is_exempt, 'reason', 'Tipo de quota invalido.');
  end if;

  v_remaining := greatest(0, v_limit - v_used);
  return jsonb_build_object('allowed', true, 'kind', p_kind, 'tier', v_tier, 'isExempt', v_is_exempt, 'used', v_used, 'limit', v_limit, 'remaining', v_remaining);
end;
$$;

revoke all on function public.consume_quota(text) from public, anon;
grant execute on function public.consume_quota(text) to authenticated;
