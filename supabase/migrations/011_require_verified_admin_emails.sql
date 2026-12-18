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
      and u.email_confirmed_at is not null
  );
$$;

revoke all on function private.has_admin_entitlements(uuid) from public, anon, authenticated;
