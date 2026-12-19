begin;
create table public.dashboard_state (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  payload jsonb not null check (
    octet_length(payload::text) <= 1800000
    and jsonb_typeof(payload) = 'object'
    and coalesce(jsonb_typeof(payload #> '{db,tasks}') = 'array', false)
    and coalesce(jsonb_typeof(payload #> '{book,entries}') = 'array', false)
    and coalesce(jsonb_typeof(payload #> '{profile,name}') = 'string', false)
  )
);
alter table public.dashboard_state enable row level security;
alter table public.dashboard_state force row level security;
revoke all on public.dashboard_state from public, anon, authenticated;
grant select, insert, update on public.dashboard_state to authenticated;

create policy dashboard_select on public.dashboard_state for select to authenticated
using (owner = (select auth.uid()));
create policy dashboard_insert on public.dashboard_state for insert to authenticated
with check (owner = (select auth.uid()));
create policy dashboard_update on public.dashboard_state for update to authenticated
using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

create function public.load_dashboard(known_revision integer)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('rev', revision, 'payload',
      case when revision is distinct from known_revision then payload end)
      from public.dashboard_state where owner = (select auth.uid())),
    '{"rev":0,"payload":null}'::jsonb
  );
$$;

create function public.save_dashboard(expected_owner uuid, expected_revision integer, snapshot jsonb)
returns integer language plpgsql security invoker set search_path = ''
as $$
declare next_revision integer;
begin
  if auth.uid() is null or expected_owner is distinct from auth.uid() then
    raise insufficient_privilege;
  end if;
  if expected_revision = 0 then
    insert into public.dashboard_state(owner, revision, payload)
    values (auth.uid(), 1, snapshot)
    on conflict (owner) do nothing returning revision into next_revision;
  else
    update public.dashboard_state
    set revision = revision + 1, payload = snapshot
    where owner = auth.uid() and revision = expected_revision
    returning revision into next_revision;
  end if;
  return next_revision;
end;
$$;

revoke all on function public.load_dashboard(integer) from public, anon;
revoke all on function public.save_dashboard(uuid,integer,jsonb) from public, anon;
grant execute on function public.load_dashboard(integer) to authenticated;
grant execute on function public.save_dashboard(uuid,integer,jsonb) to authenticated;
commit;
