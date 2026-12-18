-- Subscription tier is authoritative billing state and must not be client-editable.
create or replace function public.enforce_profile_tier_server_managed()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, auth
as $$
begin
  if new.tier is distinct from old.tier and coalesce(auth.role(), '') <> 'service_role' then
    raise exception using
      errcode = '42501',
      message = 'PROFILE_TIER_SERVER_MANAGED';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_profile_tier_server_managed() from public, anon, authenticated;

drop trigger if exists profiles_tier_server_managed on public.profiles;
create trigger profiles_tier_server_managed
before update of tier on public.profiles
for each row execute function public.enforce_profile_tier_server_managed();
