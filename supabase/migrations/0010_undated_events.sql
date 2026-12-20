-- Lets an organiser publish an event whose date is still to be announced, and moves the
-- 5th National Workshop out of the site code so organisers can edit it in Run events.
-- Run once in the Supabase SQL editor, after 0009. Contains no member data and no secrets.

-- An event with no sessions at all may now be published: its page says "Date to be announced"
-- and registration stays closed until a date is added. An event whose dates have all passed
-- still cannot be published.
create or replace function public.set_event_status(event uuid, new_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.events;
begin
  if not public.is_staff() then raise exception 'Only organisers can publish events'; end if;
  select * into e from public.events where id = event for update;
  if e.id is null then raise exception 'No such event'; end if;
  if new_status = 'published' then
    if btrim(e.title) = '' or btrim(e.summary) = '' then raise exception 'Add a title and a short summary first'; end if;
    if exists (select 1 from public.event_sessions where event_id = event)
       and not exists (select 1 from public.event_sessions where event_id = event and starts_at > now()) then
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

-- The 5th National Workshop, with the words that were on the site. Edit it in Run events.
insert into public.events (slug, format, title, summary, description, status)
values (
  '5th-national-workshop', 'workshop',
  '5th National Workshop on Machine Learning and Data Science',
  'The next edition of our national workshop. Dates and programme will be announced soon.',
  'The next edition of our national workshop on Machine Learning and Data Science. Dates and the programme will be announced soon.',
  'published')
on conflict (slug) do nothing;

select public.request_rebuild();
