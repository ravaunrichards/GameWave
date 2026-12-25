-- Run after applying gamewave_broadcast_sessions migration.
-- This read-only contract check is safe to run in a transaction.
begin;

do $$
declare
  v_rls_enabled boolean;
  v_index_definition text;
begin
  select c.relrowsecurity into v_rls_enabled
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'gamewave_broadcast_sessions';

  if v_rls_enabled is distinct from true then
    raise exception 'broadcast_sessions_rls_not_enabled';
  end if;

  if has_table_privilege('anon', 'public.gamewave_broadcast_sessions', 'select')
    or has_table_privilege('authenticated', 'public.gamewave_broadcast_sessions', 'select')
    or has_table_privilege('anon', 'public.gamewave_broadcast_sessions', 'insert')
    or has_table_privilege('authenticated', 'public.gamewave_broadcast_sessions', 'insert')
  then
    raise exception 'broadcast_sessions_client_privileges_exposed';
  end if;

  if not has_table_privilege('service_role', 'public.gamewave_broadcast_sessions', 'select')
    or not has_table_privilege('service_role', 'public.gamewave_broadcast_sessions', 'insert')
    or not has_table_privilege('service_role', 'public.gamewave_broadcast_sessions', 'update')
  then
    raise exception 'broadcast_sessions_service_role_privileges_missing';
  end if;

  select indexdef into v_index_definition
  from pg_indexes
  where schemaname = 'public'
    and indexname = 'gamewave_broadcast_sessions_one_prepared_per_room';

  if v_index_definition is null or position('WHERE (status = ''prepared''::text)' in v_index_definition) = 0 then
    raise exception 'broadcast_sessions_active_room_unique_index_missing';
  end if;
end;
$$;

rollback;
