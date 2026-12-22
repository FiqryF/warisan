-- No backfill. Only an Auth INSERT can start a new lifetime.
create table warisan_private.session_activity (
  session_id uuid primary key references auth.sessions(id) on delete cascade,
  last_activity_at timestamptz not null default clock_timestamp(),
  revoked_at timestamptz
);
alter table warisan_private.session_activity enable row level security;
revoke all on warisan_private.session_activity from public, anon, authenticated, service_role;
create index session_cleanup on warisan_private.session_activity(last_activity_at);

create function warisan_private.start_session() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into warisan_private.session_activity(session_id) values (new.id);
  return new;
end $$;
revoke all on function warisan_private.start_session() from public, anon, authenticated;
create trigger warisan_session_start after insert on auth.sessions
for each row execute function warisan_private.start_session();

create or replace function warisan_private.current_session_valid(actor uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select actor = auth.uid() and exists (
    select 1 from auth.sessions s join warisan_private.session_activity a on a.session_id=s.id
    where s.id=nullif(auth.jwt()->>'session_id','')::uuid and s.user_id=actor
      and (s.not_after is null or s.not_after > statement_timestamp())
      and a.revoked_at is null and a.last_activity_at + interval '120 minutes' > statement_timestamp()
  )
$$;

-- Restrictive policies intersect the existing permissive grants.
create function warisan_private.session_allowed() returns boolean
language sql stable security definer set search_path = '' as $$
  select warisan_private.current_session_valid(auth.uid())
$$;
revoke all on function warisan_private.session_allowed() from public, anon;
grant execute on function warisan_private.session_allowed() to authenticated;
do $$
declare target record;
begin
  for target in select distinct schemaname,tablename from pg_policies
    where (schemaname='public' or (schemaname='storage' and tablename='objects'))
      and 'authenticated'=any(roles) and not ('anon'=any(roles))
  loop
    execute format('create policy warisan_idle on %I.%I as restrictive for all to authenticated
      using ((select warisan_private.session_allowed()))
      with check ((select warisan_private.session_allowed()))',target.schemaname,target.tablename);
  end loop;
end $$;

create function public.session_status(action text default 'check') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  sid uuid := nullif(auth.jwt()->>'session_id','')::uuid;
  last_seen timestamptz;
  t timestamptz;
begin
  if action is null or action not in ('check','touch','logout') then raise invalid_parameter_value; end if;
  if not warisan_private.current_session_valid(auth.uid()) then return null; end if;
  if action='check' then
    select last_activity_at into last_seen from warisan_private.session_activity
      where session_id=sid and revoked_at is null;
  else
    select last_activity_at into last_seen from warisan_private.session_activity
      where session_id=sid and revoked_at is null for update;
  end if;
  t := clock_timestamp();
  if last_seen is null or last_seen + interval '120 minutes' <= t then return null; end if;
  if action='logout' then
    update warisan_private.session_activity set revoked_at=t where session_id=sid;
    return null;
  elsif action='touch' and last_seen <= t - interval '1 second' then
    update warisan_private.session_activity set last_activity_at=t where session_id=sid;
    last_seen := t;
  end if;
  return jsonb_build_object('remaining_ms',floor(extract(epoch from last_seen + interval '120 minutes' - t)*1000),
    'generation',md5(sid::text));
end $$;
revoke all on function public.session_status(text) from public, anon, service_role;
grant execute on function public.session_status(text) to authenticated;

create function warisan_private.cleanup_sessions() returns void
language sql security definer set search_path = '' as $$
  delete from warisan_private.session_activity
    where last_activity_at <= statement_timestamp() - interval '120 minutes' or revoked_at is not null
$$;
revoke all on function warisan_private.cleanup_sessions() from public, anon, authenticated, service_role;
