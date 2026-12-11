-- Attendance and certificates. Run once in the Supabase SQL editor, after 0006.
-- Contains no member data and no secrets.

alter table public.events
  add column signatory_name  text not null default '' check (char_length(signatory_name) <= 120),
  add column signatory_title text not null default '' check (char_length(signatory_title) <= 160);
grant update (signatory_name, signatory_title) on public.events to authenticated;

create table public.attendance (
  registration_id uuid primary key references public.registrations (id) on delete cascade,
  how             text not null check (how in ('join', 'organiser')),
  attended_at     timestamptz not null default now()
);

-- A copy of what is printed, so a certificate stays true if the event is edited later.
-- It keeps only a name after a guest's other details are deleted.
create table public.certificates (
  code            text primary key default replace(gen_random_uuid()::text, '-', ''),
  registration_id uuid unique references public.registrations (id) on delete set null,
  user_id         uuid references auth.users (id) on delete cascade,
  details         jsonb not null,
  issued_at       timestamptz not null default now()
);

alter table public.attendance   enable row level security;
alter table public.certificates enable row level security;
revoke all on public.attendance, public.certificates from anon, authenticated;
grant select on public.attendance to authenticated;
create policy "own attendance, host or organiser" on public.attendance for select to authenticated
  using (exists (select 1 from public.registrations r where r.id = registration_id
                 and (r.user_id = auth.uid() or public.runs_event(r.event_id))));

-- Pressing "Join now" counts, from 15 minutes before a session until it ends.
create function public.record_join(reg uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.attendance (registration_id, how)
  select r.id, 'join' from public.registrations r join public.events e on e.id = r.event_id
  where r.id = reg and r.status = 'confirmed' and e.status = 'published' and exists (
    select 1 from public.event_sessions s where s.event_id = e.id
      and now() between s.starts_at - interval '15 minutes' and s.starts_at + make_interval(mins => s.minutes))
  on conflict do nothing
$$;

create function public.i_joined(event uuid) returns void
language sql security definer set search_path = '' as $$
  select public.record_join(id) from public.registrations
  where event_id = event and user_id = auth.uid() and not public.is_blocked()
$$;

create function public.set_attended(reg uuid, present boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.registrations;
begin
  select * into r from public.registrations where id = reg;
  if r.id is null or not public.runs_event(r.event_id) then raise exception 'Only hosts and organisers can change attendance'; end if;
  if present then
    if r.status <> 'confirmed' then raise exception 'This person does not have a place'; end if;
    insert into public.attendance (registration_id, how) values (reg, 'organiser') on conflict do nothing;
  else
    delete from public.attendance where registration_id = reg;
    delete from public.certificates where registration_id = reg;
  end if;
end $$;

-- Made when first asked for: attended, the event is over, and a signatory is named.
create function public.issue_certificate(reg uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; e public.events; first_start timestamptz; last_end timestamptz; out text;
begin
  select * into r from public.registrations where id = reg for update;
  select code into out from public.certificates where registration_id = reg;
  if out is not null then return out; end if;
  select * into e from public.events where id = r.event_id;
  select min(starts_at), max(starts_at + make_interval(mins => minutes)) into first_start, last_end
    from public.event_sessions where event_id = r.event_id;
  if r.status is distinct from 'confirmed' or e.status <> 'published' or btrim(e.signatory_name) = ''
     or last_end is null or last_end > now()
     or not exists (select 1 from public.attendance where registration_id = reg) then
    return null;
  end if;
  insert into public.certificates (registration_id, user_id, details)
  values (reg, r.user_id, jsonb_build_object(
    'participant', r.name, 'format', e.format, 'title', e.title,
    'speakers', coalesce((select string_agg(s ->> 'name', ', ') from jsonb_array_elements(e.speakers) s), ''),
    'where', case when r.mode = 'room' and e.venue <> '' then 'at ' || e.venue else 'online' end,
    'starts', first_start, 'ends', last_end,
    'signatory', e.signatory_name, 'signatoryTitle', e.signatory_title))
  returning code into out;
  return out;
end $$;

create function public.my_certificate(event uuid) returns text
language sql security definer set search_path = '' as $$
  select public.issue_certificate(id) from public.registrations
  where event_id = event and user_id = auth.uid() and not public.is_blocked()
$$;

-- The public check: anyone holding a certificate's address can see what it says.
create function public.certificate(code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select c.details || jsonb_build_object('issued', c.issued_at) from public.certificates c where c.code = certificate.code
$$;

-- Guest certificates follow the person when they later sign in with the same address.
create function public.certificate_follows() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.certificates set user_id = new.user_id where registration_id = new.id;
  return null;
end $$;
create trigger registrations_claimed after update of user_id on public.registrations
  for each row when (old.user_id is null and new.user_id is not null) execute function public.certificate_follows();

revoke execute on function public.record_join(uuid), public.i_joined(uuid), public.set_attended(uuid, boolean),
  public.issue_certificate(uuid), public.my_certificate(uuid), public.certificate(text), public.certificate_follows()
  from public, anon, authenticated;
grant execute on function public.i_joined(uuid), public.set_attended(uuid, boolean), public.my_certificate(uuid) to authenticated;
grant execute on function public.certificate(text) to anon, authenticated;
grant execute on function public.record_join(uuid), public.issue_certificate(uuid) to service_role;
