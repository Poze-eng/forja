create table if not exists private.ai_generation_budget_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reserved_usd numeric(10, 4) not null check (reserved_usd >= 0),
  actual_usd numeric(10, 6) not null default 0 check (actual_usd >= 0),
  input_tokens integer,
  output_tokens integer,
  status text not null check (status in ('reserved', 'succeeded', 'failed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists ai_generation_budget_month_idx
  on private.ai_generation_budget_reservations (created_at, status);

revoke all on table private.ai_generation_budget_reservations from public, anon, authenticated;
grant select, insert, update on table private.ai_generation_budget_reservations to service_role;

create or replace function public.reserve_ai_generation_budget(
  p_user_id uuid,
  p_reservation_usd numeric,
  p_monthly_budget_usd numeric
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private, auth
as $$
declare
  v_month_start timestamptz := date_trunc('month', now() at time zone 'UTC') at time zone 'UTC';
  v_spent numeric(12, 4);
  v_reservation_id uuid;
  v_month_key integer := extract(year from now() at time zone 'UTC')::integer * 100
    + extract(month from now() at time zone 'UTC')::integer;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED';
  end if;
  if p_user_id is null or p_reservation_usd <= 0 or p_monthly_budget_usd <= 0 then
    raise exception 'INVALID_AI_BUDGET';
  end if;

  perform pg_advisory_xact_lock(9147, v_month_key);
  select coalesce(sum(reserved_usd), 0)
    into v_spent
    from private.ai_generation_budget_reservations
   where created_at >= v_month_start
     and (status in ('reserved', 'succeeded') or (status = 'failed' and reserved_usd > 0));

  if v_spent + p_reservation_usd > p_monthly_budget_usd then
    return jsonb_build_object(
      'allowed', false,
      'monthlyBudgetUsd', p_monthly_budget_usd,
      'reservedUsd', v_spent
    );
  end if;

  insert into private.ai_generation_budget_reservations (user_id, reserved_usd, status)
  values (p_user_id, p_reservation_usd, 'reserved')
  returning id into v_reservation_id;

  return jsonb_build_object(
    'allowed', true,
    'reservationId', v_reservation_id,
    'monthlyBudgetUsd', p_monthly_budget_usd,
    'reservedUsd', v_spent + p_reservation_usd
  );
end;
$$;

create or replace function public.settle_ai_generation_budget(
  p_reservation_id uuid,
  p_succeeded boolean,
  p_actual_usd numeric default 0,
  p_input_tokens integer default null,
  p_output_tokens integer default null,
  p_charge_attempt boolean default false
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, private, auth
as $$
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED';
  end if;
  if p_reservation_id is null or p_actual_usd < 0
    or coalesce(p_input_tokens, 0) < 0 or coalesce(p_output_tokens, 0) < 0 then
    raise exception 'INVALID_AI_BUDGET_SETTLEMENT';
  end if;

  update private.ai_generation_budget_reservations
     set status = case when p_succeeded then 'succeeded' else 'failed' end,
         reserved_usd = case when p_succeeded or p_charge_attempt then reserved_usd else 0 end,
         actual_usd = case when p_succeeded or p_charge_attempt then p_actual_usd else 0 end,
         input_tokens = p_input_tokens,
         output_tokens = p_output_tokens,
         completed_at = now()
   where id = p_reservation_id
     and status = 'reserved';

  if not found then
    raise exception 'AI_BUDGET_RESERVATION_NOT_FOUND';
  end if;
end;
$$;

revoke all on function public.reserve_ai_generation_budget(uuid, numeric, numeric) from public, anon, authenticated;
revoke all on function public.settle_ai_generation_budget(uuid, boolean, numeric, integer, integer, boolean) from public, anon, authenticated;
grant execute on function public.reserve_ai_generation_budget(uuid, numeric, numeric) to service_role;
grant execute on function public.settle_ai_generation_budget(uuid, boolean, numeric, integer, integer, boolean) to service_role;

create or replace function public.refund_ai_generation_quota(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED';
  end if;
  if p_user_id is null then
    raise exception 'INVALID_AI_QUOTA_REFUND';
  end if;

  perform public.ensure_current_week_quota(p_user_id);
  update public.usage_quotas
     set ai_generations_used = greatest(0, ai_generations_used - 1),
         updated_at = now()
   where user_id = p_user_id;
end;
$$;

revoke all on function public.refund_ai_generation_quota(uuid) from public, anon, authenticated;
grant execute on function public.refund_ai_generation_quota(uuid) to service_role;
