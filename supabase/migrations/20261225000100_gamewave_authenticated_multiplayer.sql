-- GameWave authenticated multiplayer foundation.
-- All room mutations execute as the authenticated caller; no service-role key is used by the browser.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.gamewave_rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 64),
  game_key text not null check (char_length(game_key) between 1 and 80),
  visibility text not null default 'private' check (visibility in ('private','unlisted','public')),
  status text not null default 'open' check (status in ('open','in_game','closed')),
  max_players integer not null default 4 check (max_players between 1 and 32),
  spectator_limit integer not null default 20 check (spectator_limit between 0 and 100),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.gamewave_room_members (
  room_id uuid not null references public.gamewave_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('host','player','spectator')),
  joined_at timestamptz not null default now(),
  primary key (room_id,user_id)
);

create table if not exists public.gamewave_room_invites (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.gamewave_rooms(id) on delete cascade,
  token_hash text not null unique,
  role text not null check (role in ('player','spectator')),
  expires_at timestamptz not null,
  max_uses integer not null default 1 check (max_uses between 1 and 100),
  uses integer not null default 0 check (uses >= 0),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists gamewave_rooms_visibility_status_idx on public.gamewave_rooms(visibility,status,created_at desc);
create index if not exists gamewave_room_members_user_idx on public.gamewave_room_members(user_id,joined_at desc);
create index if not exists gamewave_room_invites_room_idx on public.gamewave_room_invites(room_id);

alter table public.gamewave_rooms enable row level security;
alter table public.gamewave_room_members enable row level security;
alter table public.gamewave_room_invites enable row level security;

drop policy if exists gamewave_rooms_read on public.gamewave_rooms;
create policy gamewave_rooms_read on public.gamewave_rooms for select to authenticated
using (
  visibility = 'public'
  or created_by = (select auth.uid())
  or exists (select 1 from public.gamewave_room_members m where m.room_id = id and m.user_id = (select auth.uid()))
);

drop policy if exists gamewave_members_read_self_or_room on public.gamewave_room_members;
create policy gamewave_members_read_self_or_room on public.gamewave_room_members for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (select 1 from public.gamewave_room_members mine where mine.room_id = room_id and mine.user_id = (select auth.uid()))
);

-- No direct client writes. Mutations are exposed only through the guarded RPCs below.
revoke insert, update, delete on public.gamewave_rooms from anon, authenticated;
revoke insert, update, delete on public.gamewave_room_members from anon, authenticated;
revoke all on public.gamewave_room_invites from anon, authenticated;
grant select on public.gamewave_rooms, public.gamewave_room_members to authenticated;

create or replace function public.gamewave_create_room(
  p_name text, p_game_key text, p_visibility text default 'private',
  p_max_players integer default 4, p_spectator_limit integer default 20
) returns uuid
language plpgsql security definer set search_path = public, auth, extensions
as $$
declare v_uid uuid := auth.uid(); v_room uuid;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if length(trim(p_name)) not between 3 and 64 then raise exception 'Room name must be 3–64 characters'; end if;
  if length(trim(p_game_key)) not between 1 and 80 then raise exception 'Invalid game key'; end if;
  if p_visibility not in ('private','unlisted','public') then raise exception 'Invalid room visibility'; end if;
  if p_max_players not between 1 and 32 or p_spectator_limit not between 0 and 100 then raise exception 'Invalid room capacity'; end if;
  insert into public.gamewave_rooms(name,game_key,visibility,max_players,spectator_limit,created_by)
  values(trim(p_name),trim(p_game_key),p_visibility,p_max_players,p_spectator_limit,v_uid)
  returning id into v_room;
  insert into public.gamewave_room_members(room_id,user_id,role) values(v_room,v_uid,'host');
  return v_room;
end $$;

create or replace function public.gamewave_join_public_room(p_room_id uuid,p_role text default 'player')
returns void language plpgsql security definer set search_path=public,auth
as $$
declare v_uid uuid:=auth.uid(); v_room public.gamewave_rooms%rowtype; v_count integer;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_role not in ('player','spectator') then raise exception 'Invalid room role'; end if;
  select * into v_room from public.gamewave_rooms where id=p_room_id and visibility='public' and status='open' for update;
  if not found then raise exception 'Public room is unavailable'; end if;
  select count(*) into v_count from public.gamewave_room_members where room_id=p_room_id and role in ('host','player');
  if p_role='player' and v_count>=v_room.max_players then raise exception 'Room is full'; end if;
  select count(*) into v_count from public.gamewave_room_members where room_id=p_room_id and role='spectator';
  if p_role='spectator' and v_count>=v_room.spectator_limit then raise exception 'Spectator limit reached'; end if;
  insert into public.gamewave_room_members(room_id,user_id,role) values(p_room_id,v_uid,p_role)
  on conflict(room_id,user_id) do nothing;
end $$;

create or replace function public.gamewave_create_invite(
  p_room_id uuid,p_role text default 'player',p_expires_in_seconds integer default 3600,p_max_uses integer default 1
) returns text language plpgsql security definer set search_path=public,auth,extensions
as $$
declare v_uid uuid:=auth.uid(); v_token text:=encode(extensions.gen_random_bytes(32),'hex');
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not exists(select 1 from public.gamewave_room_members where room_id=p_room_id and user_id=v_uid and role='host') then raise exception 'Host permission required'; end if;
  if p_role not in ('player','spectator') or p_expires_in_seconds not between 60 and 604800 or p_max_uses not between 1 and 100 then raise exception 'Invalid invite settings'; end if;
  insert into public.gamewave_room_invites(room_id,token_hash,role,expires_at,max_uses,created_by)
  values(p_room_id,encode(extensions.digest(v_token,'sha256'),'hex'),p_role,now()+make_interval(secs=>p_expires_in_seconds),p_max_uses,v_uid);
  return v_token;
end $$;

create or replace function public.gamewave_redeem_invite(p_token text) returns uuid
language plpgsql security definer set search_path=public,auth,extensions
as $$
declare v_uid uuid:=auth.uid(); v_inv public.gamewave_room_invites%rowtype; v_room public.gamewave_rooms%rowtype; v_count integer;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_inv from public.gamewave_room_invites where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and expires_at>now() and uses<max_uses for update;
  if not found then raise exception 'Invite is invalid or expired'; end if;
  select * into v_room from public.gamewave_rooms where id=v_inv.room_id and status='open' for update;
  if not found then raise exception 'Room is unavailable'; end if;
  if v_inv.role='player' then
    select count(*) into v_count from public.gamewave_room_members where room_id=v_room.id and role in ('host','player');
    if v_count>=v_room.max_players then raise exception 'Room is full'; end if;
  else
    select count(*) into v_count from public.gamewave_room_members where room_id=v_room.id and role='spectator';
    if v_count>=v_room.spectator_limit then raise exception 'Spectator limit reached'; end if;
  end if;
  insert into public.gamewave_room_members(room_id,user_id,role) values(v_room.id,v_uid,v_inv.role)
  on conflict(room_id,user_id) do nothing;
  update public.gamewave_room_invites set uses=uses+1 where id=v_inv.id;
  return v_room.id;
end $$;

revoke all on function public.gamewave_create_room(text,text,text,integer,integer) from public,anon;
revoke all on function public.gamewave_join_public_room(uuid,text) from public,anon;
revoke all on function public.gamewave_create_invite(uuid,text,integer,integer) from public,anon;
revoke all on function public.gamewave_redeem_invite(text) from public,anon;
grant execute on function public.gamewave_create_room(text,text,text,integer,integer) to authenticated;
grant execute on function public.gamewave_join_public_room(uuid,text) to authenticated;
grant execute on function public.gamewave_create_invite(uuid,text,integer,integer) to authenticated;
grant execute on function public.gamewave_redeem_invite(text) to authenticated;

do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    begin alter publication supabase_realtime add table public.gamewave_rooms; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.gamewave_room_members; exception when duplicate_object then null; end;
  end if;
end $$;
