-- Isolated PostgreSQL only. No hosted connection. Run the migration at the marker.
create role authenticated;
create role anon;
create role service_role;
create schema warisan_private;
create schema auth;
create schema storage;
create table auth.sessions(id uuid primary key, user_id uuid, not_after timestamptz);
create function auth.uid() returns uuid language sql as $$ select '00000000-0000-4000-8000-000000000001'::uuid $$;
create function auth.jwt() returns jsonb language sql as $$ select jsonb_build_object('session_id',current_setting('test.sid')) $$;
create table public.profiles (id int);
create table storage.objects (id int);
insert into public.profiles values (1);
insert into storage.objects values (1);
grant usage on schema storage,warisan_private to authenticated;
grant select on public.profiles,storage.objects to authenticated;
alter table public.profiles enable row level security;
alter table storage.objects enable row level security;
create policy own on public.profiles for select to authenticated using(true);
create policy own on storage.objects for select to authenticated using(true);
insert into auth.sessions values ('10000000-0000-4000-8000-000000000001',auth.uid(),null);
-- MIGRATION
set test.sid='10000000-0000-4000-8000-000000000001';
do $$ begin assert public.session_status('touch') is null; end $$;
insert into auth.sessions values
 ('10000000-0000-4000-8000-000000000002',auth.uid(),null),
 ('10000000-0000-4000-8000-000000000003',auth.uid(),null);
set test.sid='10000000-0000-4000-8000-000000000002';
set role authenticated;
do $$ begin
 assert (select count(*) from public.profiles)=1;
 assert (select count(*) from storage.objects)=1;
 assert not has_table_privilege('authenticated','warisan_private.session_activity','UPDATE');
end $$;
reset role;
do $$
declare minutes int; remaining int;
begin
 foreach minutes in array array[30,114,115,119,120,121,4320] loop
   update warisan_private.session_activity set last_activity_at=clock_timestamp()-make_interval(mins=>minutes) where session_id=current_setting('test.sid')::uuid;
   remaining:=(public.session_status()->>'remaining_ms')::int;
   if minutes<120 then
     assert remaining between (120-minutes)*60000-1000 and (120-minutes)*60000;
     assert (public.session_status('touch')->>'remaining_ms')::int>7199000;
   else
     assert remaining is null;
     assert public.session_status('touch') is null;
   end if;
 end loop;
end $$;
set role authenticated;
do $$ begin
 assert (select count(*) from public.profiles)=0;
 assert (select count(*) from storage.objects)=0;
end $$;
set test.sid='10000000-0000-4000-8000-000000000003';
do $$ begin
 assert public.session_status() is not null;
 perform public.session_status('logout');
 assert public.session_status('touch') is null;
end $$;
reset role;
select warisan_private.cleanup_sessions();
do $$ begin assert not exists(select from warisan_private.session_activity); end $$;
