-- Transactional Phase 4 integration test.
-- Creates synthetic auth.users rows and rolls back everything at the end.
-- Safe to run in a dedicated GameWave project; no test accounts or room data persist.
begin;

do $$
declare
  v_host uuid := gen_random_uuid();
  v_player uuid := gen_random_uuid();
  v_spectator uuid := gen_random_uuid();
  v_overflow uuid := gen_random_uuid();
  v_suffix text := replace(gen_random_uuid()::text,'-','');
begin
  insert into auth.users (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,is_anonymous,is_sso_user)
  values
    (v_host,'authenticated','authenticated','gw-host-'||v_suffix||'@example.invalid','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now(),false,false),
    (v_player,'authenticated','authenticated','gw-player-'||v_suffix||'@example.invalid','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now(),false,false),
    (v_spectator,'authenticated','authenticated','gw-spectator-'||v_suffix||'@example.invalid','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now(),false,false),
    (v_overflow,'authenticated','authenticated','gw-overflow-'||v_suffix||'@example.invalid','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb,now(),now(),false,false);

  perform set_config('gamewave.test.host_id',v_host::text,true);
  perform set_config('gamewave.test.player_id',v_player::text,true);
  perform set_config('gamewave.test.spectator_id',v_spectator::text,true);
  perform set_config('gamewave.test.overflow_id',v_overflow::text,true);
end $$;

set local role authenticated;
do $$
declare
  v_host uuid := current_setting('gamewave.test.host_id')::uuid;
  v_player uuid := current_setting('gamewave.test.player_id')::uuid;
  v_spectator uuid := current_setting('gamewave.test.spectator_id')::uuid;
  v_overflow uuid := current_setting('gamewave.test.overflow_id')::uuid;
  v_room uuid;
  v_invite text;
  v_joined uuid;
  v_session uuid;
  v_active jsonb;
  v_failed boolean;
begin
  perform set_config('request.jwt.claim.sub',v_host::text,true);
  v_room := public.gamewave_create_room('Phase 4 integration room','neon-drift','public',2,1);
  v_invite := public.gamewave_create_invite(v_room,'spectator',3600,1);

  perform set_config('request.jwt.claim.sub',v_player::text,true);
  perform public.gamewave_join_public_room(v_room,'player');
  perform public.gamewave_update_member_presence(v_room,'connected');

  v_failed := false;
  perform set_config('request.jwt.claim.sub',v_overflow::text,true);
  begin
    perform public.gamewave_join_public_room(v_room,'player');
  exception when others then
    if sqlerrm = 'room_full' then v_failed := true; else raise; end if;
  end;
  if not v_failed then raise exception 'room_capacity_test_failed'; end if;

  perform set_config('request.jwt.claim.sub',v_spectator::text,true);
  v_joined := public.gamewave_redeem_invite(v_invite);
  if v_joined <> v_room then raise exception 'invite_redeem_test_failed'; end if;

  v_failed := false;
  perform set_config('request.jwt.claim.sub',v_overflow::text,true);
  begin
    perform public.gamewave_redeem_invite(v_invite);
  exception when others then
    if sqlerrm = 'invite_invalid_expired_or_exhausted' then v_failed := true; else raise; end if;
  end;
  if not v_failed then raise exception 'single_use_invite_test_failed'; end if;

  v_failed := false;
  perform set_config('request.jwt.claim.sub',v_player::text,true);
  begin
    perform public.gamewave_start_session(v_room);
  exception when others then
    if sqlerrm = 'host_permission_required' then v_failed := true; else raise; end if;
  end;
  if not v_failed then raise exception 'host_authorization_test_failed'; end if;

  perform set_config('request.jwt.claim.sub',v_host::text,true);
  v_session := public.gamewave_start_session(v_room);
  perform public.gamewave_set_session_status(v_session,'paused');
  perform public.gamewave_set_session_status(v_session,'running');
  v_active := public.gamewave_get_my_active_room();
  if v_active->>'session_id' <> v_session::text then raise exception 'active_room_recovery_test_failed'; end if;
  perform set_config('gamewave.test.room_id',v_room::text,true);
  perform set_config('gamewave.test.session_id',v_session::text,true);
end $$;

reset role;
set local role service_role;
update public.gamewave_room_members
set state='connected', last_seen_at=now()-interval '5 minutes'
where room_id=current_setting('gamewave.test.room_id')::uuid
  and user_id=current_setting('gamewave.test.player_id')::uuid;
reset role;
set local role authenticated;
do $$
declare
  v_host uuid := current_setting('gamewave.test.host_id')::uuid;
  v_player uuid := current_setting('gamewave.test.player_id')::uuid;
  v_room uuid := current_setting('gamewave.test.room_id')::uuid;
  v_active jsonb;
  v_presence text;
begin
  perform set_config('request.jwt.claim.sub',v_host::text,true);
  v_active := public.gamewave_get_my_active_room();
  if v_active->>'room_id' <> v_room::text then raise exception 'active_room_recovery_test_failed'; end if;
  select state into v_presence from public.gamewave_room_members where room_id=v_room and user_id=v_player;
  if v_presence <> 'disconnected' then raise exception 'stale_presence_expiry_test_failed'; end if;
end $$;

reset role;
set local role service_role;
do $$
declare
  v_session uuid := current_setting('gamewave.test.session_id')::uuid;
  v_player uuid := current_setting('gamewave.test.player_id')::uuid;
  v_spectator uuid := current_setting('gamewave.test.spectator_id')::uuid;
  v_result bigint;
  v_failed boolean;
  i integer;
begin
  v_result := public.gamewave_commit_simulation_snapshot(v_session,v_player,0,'{"gameKey":"neon-drift","tick":1}'::jsonb);
  if v_result <> 1 then raise exception 'first_authoritative_commit_failed'; end if;

  v_failed := false;
  begin
    perform public.gamewave_commit_simulation_snapshot(v_session,v_player,0,'{"gameKey":"neon-drift","tick":2}'::jsonb);
  exception when others then
    if sqlerrm = 'stale_sequence' then v_failed := true; else raise; end if;
  end;
  if not v_failed then raise exception 'stale_sequence_guard_failed'; end if;

  v_failed := false;
  begin
    perform public.gamewave_commit_simulation_snapshot(v_session,v_spectator,1,'{"gameKey":"neon-drift","tick":2}'::jsonb);
  exception when others then
    if sqlerrm = 'player_membership_required' then v_failed := true; else raise; end if;
  end;
  if not v_failed then raise exception 'spectator_write_guard_failed'; end if;

  for i in 2..30 loop
    v_result := public.gamewave_commit_simulation_snapshot(v_session,v_player,i-1,jsonb_build_object('gameKey','neon-drift','tick',i));
  end loop;

  v_failed := false;
  begin
    perform public.gamewave_commit_simulation_snapshot(v_session,v_player,30,'{"gameKey":"neon-drift","tick":31}'::jsonb);
  exception when others then
    if sqlerrm = 'input_rate_limited' then v_failed := true; else raise; end if;
  end;
  if not v_failed then raise exception 'input_rate_limit_test_failed'; end if;
end $$;

reset role;
set local role authenticated;
do $$
declare
  v_host uuid := current_setting('gamewave.test.host_id')::uuid;
  v_player uuid := current_setting('gamewave.test.player_id')::uuid;
  v_overflow uuid := current_setting('gamewave.test.overflow_id')::uuid;
  v_room uuid := current_setting('gamewave.test.room_id')::uuid;
  v_failed boolean := false;
begin
  perform set_config('request.jwt.claim.sub',v_overflow::text,true);
  begin
    perform public.gamewave_leave_room(v_room);
  exception when others then
    if sqlerrm = 'room_membership_required' then v_failed := true; else raise; end if;
  end;
  if not v_failed then raise exception 'non_member_leave_guard_failed'; end if;

  perform set_config('request.jwt.claim.sub',v_player::text,true);
  perform public.gamewave_leave_room(v_room);

  perform set_config('request.jwt.claim.sub',v_host::text,true);
  perform public.gamewave_leave_room(v_room);
end $$;

reset role;
do $$
declare
  v_room uuid := current_setting('gamewave.test.room_id')::uuid;
  v_session uuid := current_setting('gamewave.test.session_id')::uuid;
  v_room_status text;
  v_session_status text;
begin
  select status into v_room_status from public.gamewave_rooms where id=v_room;
  select status into v_session_status from public.gamewave_sessions where id=v_session;
  if v_room_status <> 'closed' then raise exception 'host_close_room_test_failed'; end if;
  if v_session_status <> 'aborted' then raise exception 'host_departure_session_abort_test_failed'; end if;
end $$;

rollback;
