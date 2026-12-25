-- Add GameWave room tables to Supabase Realtime after the core schema is applied.
do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    begin alter publication supabase_realtime add table public.gamewave_rooms; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.gamewave_room_members; exception when duplicate_object then null; end;
  end if;
end $$;
