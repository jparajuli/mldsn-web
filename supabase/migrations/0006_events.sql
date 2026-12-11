-- Events, stage 1: events, registration for members and guests, waiting list,
-- protected meeting link and the email queue. Run once in the Supabase SQL
-- editor, after 0004. Contains no member data and no secrets.

create table public.events (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  format       text not null default 'webinar' check (format in ('webinar', 'workshop', 'hybrid')),
  title        text not null default '' check (char_length(title) <= 150),
  summary      text not null default '' check (char_length(summary) <= 600),
  description  text not null default '' check (char_length(description) <= 20000),
  speakers     jsonb not null default '[]' check (jsonb_typeof(speakers) = 'array' and char_length(speakers::text) <= 4000),
  venue        text not null default '' check (char_length(venue) <= 200),
  online_seats integer not null default 90 check (online_seats between 0 and 95), -- Meet holds 100, team included
  room_seats   integer not null default 0 check (room_seats between 0 and 1000),
  status       text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger events_touch before update on public.events for each row execute function public.touch_updated_at();

create table public.event_sessions (
  id        uuid primary key default gen_random_uuid(),
  event_id  uuid not null references public.events (id) on delete cascade,
  starts_at timestamptz not null,
  minutes   integer not null default 50 check (minutes between 15 and 60) -- free Meet stops at 60
);

-- Never readable by the public or by members.
create table public.event_links (
  event_id    uuid primary key references public.events (id) on delete cascade,
  meeting_url text not null default '' check (meeting_url = '' or (meeting_url ~* '^https://[^[:space:]"<>]+$' and char_length(meeting_url) <= 300))
);

create table public.registrations (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events (id) on delete cascade,
  user_id    uuid references auth.users (id) on delete cascade, -- empty for guests
  name       text not null check (char_length(btrim(name)) between 1 and 120),
  email      text not null check (email = lower(email) and email ~ '^[^[:space:]@<>",;]+@[^[:space:]@<>",;]+\.[a-z0-9-]+$' and char_length(email) <= 200),
  mode       text not null default 'online' check (mode in ('online', 'room')),
  status     text not null default 'pending' check (status in ('pending', 'confirmed', 'waiting', 'cancelled')),
  question   text not null default '' check (char_length(question) <= 500),
  queued_at  timestamptz not null default now(), -- place in the waiting list
  created_at timestamptz not null default now(),
  unique (event_id, email)
);

create table public.event_mail (
  id              bigint generated always as identity primary key,
  registration_id uuid references public.registrations (id) on delete set null, -- kept for the daily count
  kind            text not null check (kind in ('confirm_link', 'confirmed', 'waiting', 'promoted', 'changed', 'cancelled', 'reminder')),
  created_at      timestamptz not null default now(),
  claimed_at      timestamptz,
  sent_at         timestamptz,
  attempts        integer not null default 0
);

-- Who does what on the day.
create table public.event_team (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id  uuid not null references auth.users (id) on delete cascade,
  role     text not null check (role in ('host', 'moderator', 'tech lead', 'speaker', 'helper')),
  primary key (event_id, user_id, role)
);

-- Access rules -------------------------------------------------------------

alter table public.events         enable row level security;
alter table public.event_sessions enable row level security;
alter table public.event_links    enable row level security;
alter table public.registrations  enable row level security;
alter table public.event_mail     enable row level security;
revoke all on public.events, public.event_sessions, public.event_links, public.registrations, public.event_mail from anon, authenticated;

grant select on public.events, public.event_sessions to anon, authenticated;
grant insert (slug, format, title, summary, description, speakers, venue, online_seats, room_seats) on public.events to authenticated;
grant update (format, title, summary, description, speakers, venue, online_seats, room_seats) on public.events to authenticated;
grant delete on public.events to authenticated;
grant select, insert, update, delete on public.event_sessions, public.event_links to authenticated;
grant select on public.registrations, public.event_mail to authenticated;

create policy "public sees published events" on public.events for select to anon using (status <> 'draft');
create policy "members see published events" on public.events for select to authenticated using (status <> 'draft' or public.is_staff());
create policy "organisers add events" on public.events for insert to authenticated with check (public.is_staff());
create policy "organisers edit events" on public.events for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "organisers delete drafts" on public.events for delete to authenticated using (public.is_staff() and status = 'draft');

create policy "public sees times" on public.event_sessions for select to anon
  using (exists (select 1 from public.events e where e.id = event_id and e.status <> 'draft'));
create policy "members see times" on public.event_sessions for select to authenticated
  using (exists (select 1 from public.events e where e.id = event_id));
create policy "organisers manage times" on public.event_sessions for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "organisers manage links" on public.event_links for all to authenticated using (public.is_staff()) with check (public.is_staff());
create function public.runs_event(event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff() or (not public.is_blocked() and exists (
    select 1 from public.event_team where event_id = event and user_id = auth.uid() and role in ('host', 'moderator')))
$$;
alter table public.event_team enable row level security;
revoke all on public.event_team from anon, authenticated;
create policy "own registration, host or organiser" on public.registrations for select to authenticated
  using (user_id = auth.uid() or public.runs_event(event_id));
create policy "organisers see the queue" on public.event_mail for select to authenticated using (public.is_staff());

-- Team ----------------------------------------------------------------------

create function public.team_add(event uuid, member_email text, member_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if not public.is_staff() then raise exception 'Only organisers can choose the team'; end if;
  select id into who from public.profiles where lower(email) = lower(btrim(member_email)) limit 1;
  if who is null then raise exception 'No member has that address. Ask them to sign in once first'; end if;
  insert into public.event_team (event_id, user_id, role) values (event, who, member_role) on conflict do nothing;
end $$;

create function public.team_remove(event uuid, member uuid, member_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Only organisers can choose the team'; end if;
  delete from public.event_team where event_id = event and user_id = member and role = member_role;
end $$;

create function public.team_list(event uuid) returns table (user_id uuid, name text, role text)
language sql stable security definer set search_path = '' as $$
  select t.user_id, coalesce(nullif(p.full_name, ''), p.email), t.role
  from public.event_team t join public.profiles p on p.id = t.user_id
  where t.event_id = event and public.runs_event(event) order by t.role, 2
$$;

-- Seats --------------------------------------------------------------------

-- Not callable from outside. Every change of seats goes through one lock per event.
create function public.take_seat(reg uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; e public.events; taken integer; outcome text;
begin
  select * into r from public.registrations where id = reg;
  perform pg_advisory_xact_lock(hashtext('seats' || r.event_id::text));
  select * into e from public.events where id = r.event_id;
  select count(*) into taken from public.registrations where event_id = r.event_id and mode = r.mode and status = 'confirmed' and id <> reg;
  outcome := case when taken < (case r.mode when 'room' then e.room_seats else e.online_seats end) then 'confirmed' else 'waiting' end;
  update public.registrations set status = outcome, queued_at = now() where id = reg;
  return outcome;
end $$;

-- Gives free seats to the people who have waited longest, and tells them.
create function public.fill_seats(event uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.events; m text; free integer; r record;
begin
  perform pg_advisory_xact_lock(hashtext('seats' || event::text));
  select * into e from public.events where id = event;
  if e.id is null or e.status <> 'published' then return; end if;
  if not exists (select 1 from public.event_sessions where event_id = event and starts_at + make_interval(mins => minutes) > now()) then return; end if;
  foreach m in array array['online', 'room'] loop
    free := (case m when 'room' then e.room_seats else e.online_seats end)
      - (select count(*) from public.registrations where event_id = event and mode = m and status = 'confirmed');
    for r in select id from public.registrations where event_id = event and mode = m and status = 'waiting'
             order by queued_at, id limit greatest(free, 0) loop
      update public.registrations set status = 'confirmed' where id = r.id;
      insert into public.event_mail (registration_id, kind) values (r.id, 'promoted');
    end loop;
  end loop;
end $$;

create function public.seat_freed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'confirmed' and (tg_op = 'DELETE' or new.status <> 'confirmed') then perform public.fill_seats(old.event_id); end if;
  return null;
end $$;
create trigger registrations_freed after update of status or delete on public.registrations
  for each row execute function public.seat_freed();

create function public.seats_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.fill_seats(new.id);
  return null;
end $$;
create trigger events_seats after update of online_seats, room_seats on public.events
  for each row execute function public.seats_changed();

create function public.seats_left(event uuid) returns table (online integer, room integer)
language sql stable security definer set search_path = '' as $$
  select greatest(e.online_seats - (select count(*) from public.registrations r where r.event_id = e.id and r.mode = 'online' and r.status = 'confirmed'), 0)::integer,
         greatest(e.room_seats - (select count(*) from public.registrations r where r.event_id = e.id and r.mode = 'room' and r.status = 'confirmed'), 0)::integer
  from public.events e where e.id = event and (e.status <> 'draft' or public.is_staff())
$$;

create function public.is_open(event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events e join public.event_sessions s on s.event_id = e.id
    where e.id = event and e.status = 'published' and s.starts_at + make_interval(mins => s.minutes) > now())
$$;

-- Publishing ---------------------------------------------------------------

create function public.set_event_status(event uuid, new_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.events;
begin
  if not public.is_staff() then raise exception 'Only organisers can publish events'; end if;
  select * into e from public.events where id = event for update;
  if e.id is null then raise exception 'No such event'; end if;
  if new_status = 'published' then
    if btrim(e.title) = '' or btrim(e.summary) = '' then raise exception 'Add a title and a short summary first'; end if;
    if not exists (select 1 from public.event_sessions where event_id = event and starts_at > now()) then
      raise exception 'Add a date and time in the future first';
    end if;
  elsif new_status = 'draft' then
    if exists (select 1 from public.registrations where event_id = event and status in ('confirmed', 'waiting')) then
      raise exception 'People have registered. Cancel the event instead, so they are told';
    end if;
  elsif new_status <> 'cancelled' then
    raise exception 'No such status';
  end if;
  update public.events set status = new_status where id = event;
  if new_status = 'cancelled' and e.status = 'published' then
    insert into public.event_mail (registration_id, kind)
    select id, 'cancelled' from public.registrations where event_id = event and status in ('confirmed', 'waiting');
  end if;
  perform public.request_rebuild();
end $$;

-- A published page is rebuilt when its words change.
create function public.event_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'draft' and (new.format, new.title, new.summary, new.description, new.speakers, new.venue)
     is distinct from (old.format, old.title, old.summary, old.description, old.speakers, old.venue) then
    perform public.request_rebuild();
  end if;
  return null;
end $$;
create trigger events_rebuild after update on public.events for each row execute function public.event_changed();

-- Moving a date tells the people registered and sends a new reminder.
create function public.session_moved() returns trigger
language plpgsql security definer set search_path = '' as $$
declare target uuid := coalesce(new.event_id, old.event_id);
begin
  if tg_op = 'UPDATE' and (new.starts_at, new.minutes) is not distinct from (old.starts_at, old.minutes) then return null; end if;
  if not exists (select 1 from public.events where id = target and status = 'published') then return null; end if;
  if tg_op <> 'INSERT' then
    delete from public.event_mail m using public.registrations r
      where m.registration_id = r.id and r.event_id = target and m.kind = 'reminder';
  end if;
  insert into public.event_mail (registration_id, kind)
  select r.id, 'changed' from public.registrations r where r.event_id = target and r.status in ('confirmed', 'waiting')
    and not exists (select 1 from public.event_mail m where m.registration_id = r.id and m.kind = 'changed' and m.sent_at is null);
  perform public.request_rebuild();
  return null;
end $$;
create trigger sessions_moved after insert or update or delete on public.event_sessions
  for each row execute function public.session_moved();

-- Members -------------------------------------------------------------------

create function public.my_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(email) from auth.users where id = auth.uid()
$$;

-- Guest registrations made earlier with the same (verified) address become the member's own.
create function public.claim_my_registrations() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_blocked() then return; end if;
  update public.registrations set user_id = auth.uid() where user_id is null and email = public.my_email();
end $$;

create function public.register_me(event uuid, how text, ask text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; outcome text; address text; who text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if public.is_blocked() then raise exception 'This account is blocked'; end if;
  if not public.is_open(event) then raise exception 'Registration is closed'; end if;
  if how = 'room' and (select room_seats from public.events where id = event) = 0 then raise exception 'This event has no room seats'; end if;
  address := public.my_email();
  select coalesce(nullif(btrim(full_name), ''), split_part(address, '@', 1)) into who from public.profiles where id = auth.uid();
  perform public.claim_my_registrations();
  select * into r from public.registrations where event_id = event and (user_id = auth.uid() or email = address) limit 1;
  if r.status in ('confirmed', 'waiting') then return r.status; end if;
  if r.id is null then
    insert into public.registrations (event_id, user_id, name, email, mode, question)
    values (event, auth.uid(), left(who, 120), address, how, left(ask, 500)) returning * into r;
  else
    update public.registrations set user_id = auth.uid(), name = left(who, 120), mode = how, question = left(ask, 500) where id = r.id;
  end if;
  outcome := public.take_seat(r.id);
  insert into public.event_mail (registration_id, kind) values (r.id, case outcome when 'confirmed' then 'confirmed' else 'waiting' end);
  return outcome;
end $$;

create function public.cancel_my_registration(event uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  update public.registrations set status = 'cancelled' where event_id = event and user_id = auth.uid();
end $$;

-- The link, from 15 minutes before a session until it ends.
create function public.link_now(event uuid) returns text
language sql stable security definer set search_path = '' as $$
  select l.meeting_url from public.event_links l
  where l.event_id = event and l.meeting_url <> '' and exists (
    select 1 from public.events e join public.event_sessions s on s.event_id = e.id
    where e.id = event and e.status = 'published'
      and now() between s.starts_at - interval '15 minutes' and s.starts_at + make_interval(mins => s.minutes))
$$;

create function public.meeting_link(event uuid) returns text
language sql stable security definer set search_path = '' as $$
  select public.link_now(event)
  where not public.is_blocked()
    and exists (select 1 from public.registrations where event_id = event and user_id = auth.uid() and status = 'confirmed')
$$;

-- Guests (called only by our server, which checks the personal link first) ----

create function public.guest_register(event uuid, guest_name text, guest_email text, how text, ask text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; address text := lower(btrim(guest_email));
begin
  if not public.is_open(event) then raise exception 'Registration is closed'; end if;
  if how = 'room' and (select room_seats from public.events where id = event) = 0 then raise exception 'This event has no room seats'; end if;
  -- One at a time, so the limits below cannot be raced.
  perform pg_advisory_xact_lock(hashtext('guest'));
  select * into r from public.registrations where event_id = event and email = address;
  if r.id is not null and (select count(*) from public.event_mail m where m.registration_id = r.id and m.kind = 'confirm_link' and m.created_at > now() - interval '24 hours') >= 3 then
    return null;
  end if;
  if (select count(*) from public.event_mail where kind = 'confirm_link' and created_at > now() - interval '24 hours') >= 40 then
    raise exception 'Too many guest registrations today. Please try again tomorrow, or sign in';
  end if;
  if r.id is null then
    insert into public.registrations (event_id, name, email, mode, question)
    values (event, left(btrim(guest_name), 120), address, how, left(ask, 500)) returning * into r;
  elsif r.status in ('pending', 'cancelled') then
    update public.registrations set name = case when user_id is null then left(btrim(guest_name), 120) else name end,
      mode = how, question = left(ask, 500), status = 'pending', queued_at = now() where id = r.id;
  end if;
  insert into public.event_mail (registration_id, kind) values (r.id, 'confirm_link');
  return r.id;
end $$;

create function public.guest_confirm(reg uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.registrations;
begin
  select * into r from public.registrations where id = reg for update;
  if r.id is null then raise exception 'No such registration'; end if;
  if r.status <> 'pending' then return r.status; end if;
  if not public.is_open(r.event_id) then raise exception 'Registration is closed'; end if;
  return public.take_seat(reg);
end $$;

-- One confirmation email per registration, however often the button is pressed.
create function public.queue_confirmation(reg uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.event_mail (registration_id, kind)
  select r.id, case r.status when 'confirmed' then 'confirmed' else 'waiting' end from public.registrations r
  where r.id = reg and r.status in ('confirmed', 'waiting')
    and not exists (select 1 from public.event_mail m where m.registration_id = r.id and m.kind in ('confirmed', 'waiting') and m.created_at > now() - interval '24 hours')
$$;

create function public.guest_cancel(reg uuid) returns void
language sql security definer set search_path = '' as $$
  update public.registrations set status = 'cancelled' where id = reg
$$;

create function public.guest_view(reg uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', r.name, 'status', r.status, 'mode', r.mode, 'slug', e.slug, 'title', e.title,
    'event_status', e.status, 'venue', e.venue,
    'sessions', coalesce((select jsonb_agg(jsonb_build_object('starts_at', s.starts_at, 'minutes', s.minutes) order by s.starts_at)
                          from public.event_sessions s where s.event_id = e.id), '[]'),
    'link', case when r.status = 'confirmed' then public.link_now(e.id) end)
  from public.registrations r join public.events e on e.id = r.event_id where r.id = reg
$$;

-- Email queue (server only) ------------------------------------------------

-- Hands out the next emails, never more than 90 in 24 hours, never the same one twice at once.
create function public.claim_mail(most integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare room integer; out jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('event_mail'));
  -- Unconfirmed guests are forgotten after a week; guest details a year after the event.
  delete from public.registrations where status = 'pending' and user_id is null and queued_at < now() - interval '7 days';
  delete from public.registrations r where r.user_id is null and exists (select 1 from public.event_sessions s where s.event_id = r.event_id)
    and not exists (select 1 from public.event_sessions s where s.event_id = r.event_id and s.starts_at > now() - interval '12 months');
  -- Reminders for events starting within 48 hours.
  insert into public.event_mail (registration_id, kind)
  select r.id, 'reminder' from public.registrations r join public.events e on e.id = r.event_id
  where r.status = 'confirmed' and e.status = 'published'
    and (select min(s.starts_at) from public.event_sessions s where s.event_id = e.id) between now() and now() + interval '48 hours'
    and not exists (select 1 from public.event_mail m where m.registration_id = r.id and (m.kind = 'reminder'
      or (m.kind in ('confirmed', 'promoted') and m.created_at > now() - interval '12 hours'))); -- just told
  room := 90 - (select count(*) from public.event_mail
                where sent_at > now() - interval '24 hours' or (sent_at is null and claimed_at > now() - interval '10 minutes'));
  with picked as (
    select m.id from public.event_mail m join public.registrations r on r.id = m.registration_id
    where m.sent_at is null and m.attempts < 3 and (m.claimed_at is null or m.claimed_at < now() - interval '10 minutes')
    order by case m.kind when 'confirm_link' then 0 when 'cancelled' then 1 when 'changed' then 2 when 'promoted' then 3 when 'confirmed' then 4 when 'reminder' then 5 else 6 end, m.id
    limit greatest(least(most, room), 0)
  ), claimed as (
    update public.event_mail m set claimed_at = now(), attempts = attempts + 1 from picked where m.id = picked.id
    returning m.id, m.kind, m.registration_id
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'registration', r.id, 'guest', r.user_id is null,
      'name', r.name, 'email', r.email, 'mode', r.mode, 'status', r.status, 'slug', e.slug, 'title', e.title, 'venue', e.venue,
      'sessions', coalesce((select jsonb_agg(jsonb_build_object('starts_at', s.starts_at, 'minutes', s.minutes) order by s.starts_at)
                            from public.event_sessions s where s.event_id = e.id), '[]'))), '[]')
  into out from claimed c join public.registrations r on r.id = c.registration_id join public.events e on e.id = r.event_id;
  return out;
end $$;

create function public.mail_done(mail bigint) returns void
language sql security definer set search_path = '' as $$
  update public.event_mail set sent_at = now() where id = mail
$$;

revoke execute on function public.take_seat(uuid), public.fill_seats(uuid), public.seat_freed(), public.seats_changed(),
  public.seats_left(uuid), public.is_open(uuid), public.set_event_status(uuid, text), public.event_changed(), public.session_moved(),
  public.my_email(), public.claim_my_registrations(), public.register_me(uuid, text, text), public.cancel_my_registration(uuid),
  public.link_now(uuid), public.meeting_link(uuid), public.guest_register(uuid, text, text, text, text), public.guest_confirm(uuid),
  public.guest_cancel(uuid), public.guest_view(uuid), public.claim_mail(integer), public.mail_done(bigint),
  public.runs_event(uuid), public.team_add(uuid, text, text), public.team_remove(uuid, uuid, text), public.team_list(uuid),
  public.queue_confirmation(uuid)
  from public, anon, authenticated;
grant execute on function public.runs_event(uuid), public.team_add(uuid, text, text), public.team_remove(uuid, uuid, text), public.team_list(uuid) to authenticated;
grant execute on function public.seats_left(uuid) to anon, authenticated;
grant execute on function public.set_event_status(uuid, text), public.claim_my_registrations(), public.register_me(uuid, text, text),
  public.cancel_my_registration(uuid), public.meeting_link(uuid) to authenticated;
grant execute on function public.guest_register(uuid, text, text, text, text), public.guest_confirm(uuid), public.guest_cancel(uuid),
  public.guest_view(uuid), public.claim_mail(integer), public.mail_done(bigint), public.queue_confirmation(uuid) to service_role;

-- A sample webinar to edit. It stays a draft until an organiser adds a date and publishes it.
insert into public.events (slug, format, title, summary, description, speakers) values (
  'agentic-ai-systems-that-act', 'webinar',
  'Agentic AI: from chatbots to systems that act',
  'What makes an AI system an "agent", how agents use tools and memory, and where people still need to stay in charge.',
  E'An ordinary chatbot answers a question. An **AI agent** is given a goal, plans some steps, uses tools such as search or code, checks the result and carries on.\n\n## What we will cover\n\n1. From chatbot to agent: goals, tools, memory and feedback\n2. A walk through one agent workflow, step by step\n3. Risks and good practice: permissions, checking results and keeping people in charge\n\n## Who it is for\n\nStudents, developers and anyone curious. No programming experience is needed to follow the main ideas.\n\n## How to prepare\n\nBring one task from your own study or work that you wish a computer could do for you.',
  '[{"name": "Dr. Jhanak Parajuli", "role": "Director of Education, MounTech Solution"}]'
) on conflict (slug) do nothing;
