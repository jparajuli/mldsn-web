-- Stage 3: blocking and removing members, and announcements.
-- Run once in the Supabase SQL editor, after 0001. Contains no member data and no secrets.

-- Blocking and removing --------------------------------------------------------

-- A blocked person can still sign in to download or delete their data, nothing else.
create table public.member_blocks (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.member_blocks enable row level security;
revoke all on public.member_blocks from anon, authenticated;
grant select on public.member_blocks to authenticated;
create policy "own block or admin reads" on public.member_blocks
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create function public.is_blocked() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.member_blocks where user_id = auth.uid())
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.member_roles where user_id = auth.uid() and role in ('organiser', 'admin'))
$$;

drop policy "own profile updates" on public.profiles;
create policy "own profile updates" on public.profiles
  for update to authenticated
  using (id = auth.uid() and not public.is_blocked())
  with check (id = auth.uid() and not public.is_blocked());

-- Withdrawing email is always allowed; agreeing is not while blocked.
create or replace function public.set_email_consent(granted boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if granted and public.is_blocked() then raise exception 'This account is blocked'; end if;
  insert into public.email_consents (user_id, granted, source) values (auth.uid(), granted, 'account page');
end $$;

create or replace function public.set_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare old_role text;
begin
  if not public.is_admin() then raise exception 'Only an admin can change roles'; end if;
  perform pg_advisory_xact_lock(hashtext('member_roles'));
  select role into old_role from public.member_roles where user_id = target;
  if old_role is null then raise exception 'No such member'; end if;
  if new_role <> 'member' and exists (select 1 from public.member_blocks where user_id = target) then
    raise exception 'Unblock this person first';
  end if;
  if old_role = 'admin' and new_role <> 'admin'
     and (select count(*) from public.member_roles where role = 'admin') <= 1 then
    raise exception 'There must always be at least one admin';
  end if;
  update public.member_roles set role = new_role, updated_at = now() where user_id = target;
  insert into public.activity_log (actor, action, target, details)
  values (auth.uid(), 'role changed', target, jsonb_build_object('from', old_role, 'to', new_role));
end $$;

-- Nobody can block or remove themselves, so an admin always remains.
create function public.set_blocked(target uuid, blocked boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('member_roles'));
  if not public.is_admin() then raise exception 'Only an admin can block members'; end if;
  if target = auth.uid() then raise exception 'You cannot block yourself'; end if;
  if not exists (select 1 from public.member_roles where user_id = target) then raise exception 'No such member'; end if;
  if blocked then
    insert into public.member_blocks (user_id) values (target) on conflict do nothing;
    update public.member_roles set role = 'member', updated_at = now() where user_id = target;
  else
    delete from public.member_blocks where user_id = target;
  end if;
  insert into public.activity_log (actor, action, target)
  values (auth.uid(), case when blocked then 'member blocked' else 'member unblocked' end, target);
end $$;

create function public.remove_member(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('member_roles'));
  if not public.is_admin() then raise exception 'Only an admin can remove members'; end if;
  if target = auth.uid() then raise exception 'Delete your own account on the account page'; end if;
  if not exists (select 1 from auth.users where id = target) then raise exception 'No such member'; end if;
  insert into public.activity_log (actor, action, target) values (auth.uid(), 'member removed', target);
  delete from auth.users where id = target;
end $$;

-- Announcements -----------------------------------------------------------------

create table public.announcements (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(btrim(title)) between 1 and 150),
  body         text not null check (char_length(btrim(body)) between 1 and 5000),
  link         text not null default '' check (link = '' or (link ~* '^https://[^[:space:]"<>]+$' and char_length(link) <= 500)),
  interest     text not null default '' check (char_length(interest) <= 100), -- '' means everyone
  show_on_site boolean not null default true,
  send_email   boolean not null default true,
  status       text not null default 'draft' check (status in ('draft', 'preparing', 'sending', 'sent')),
  published_at timestamptz,
  sent_at      timestamptz,
  recipients   integer,
  broadcast_id text,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now()
);
-- One email send at a time: they share the same mailing segment.
create unique index one_send_at_a_time on public.announcements ((true)) where status in ('preparing', 'sending');

alter table public.announcements enable row level security;
revoke all on public.announcements from anon, authenticated;
grant select (id, title, body, link, published_at) on public.announcements to anon;
grant select, delete on public.announcements to authenticated;
grant insert (title, body, link, interest, show_on_site, send_email) on public.announcements to authenticated;
grant update (title, body, link, interest, show_on_site, send_email) on public.announcements to authenticated;

create policy "visitors read what is posted" on public.announcements
  for select to anon using (published_at is not null);
create policy "signed in read posted, staff read all" on public.announcements
  for select to authenticated using (published_at is not null or public.is_staff());
create policy "staff write drafts" on public.announcements
  for insert to authenticated with check (public.is_staff());
create policy "staff edit drafts" on public.announcements
  for update to authenticated using (public.is_staff() and status = 'draft') with check (public.is_staff() and status = 'draft');
create policy "staff delete drafts" on public.announcements
  for delete to authenticated using (public.is_staff() and status = 'draft');

-- For announcements that are only shown on the site.
create function public.publish_announcement(announcement uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Only organisers can publish'; end if;
  update public.announcements set status = 'sent', published_at = now(), sent_at = now()
  where id = announcement and status = 'draft' and show_on_site and not send_email;
  if not found then raise exception 'Not a draft for the site only'; end if;
  insert into public.activity_log (actor, action, details)
  values (auth.uid(), 'announcement published', jsonb_build_object('announcement', announcement));
end $$;

create function public.unpublish_announcement(announcement uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Only organisers can do this'; end if;
  update public.announcements set published_at = null where id = announcement and published_at is not null;
  if not found then raise exception 'It is not on the site'; end if;
  insert into public.activity_log (actor, action, details)
  values (auth.uid(), 'announcement taken down', jsonb_build_object('announcement', announcement));
end $$;

-- Email (used only by the server, with the secret key) ---------------------------

-- What the mailing service was last told about each address.
create table public.mail_contacts (
  email      text primary key,
  user_id    uuid not null, -- no foreign key: we must still know the address after deletion
  consent_id bigint not null
);
alter table public.mail_contacts enable row level security;
revoke all on public.mail_contacts from anon, authenticated;

-- People who may be emailed: their latest choice is yes and they are not blocked.
create function public.mail_recipients()
returns table (user_id uuid, email text, full_name text, interests text[], consent_id bigint)
language sql stable security definer set search_path = '' as $$
  select p.id, lower(p.email), p.full_name, p.interests, c.id
  from public.profiles p
  join lateral (select e.id, e.granted from public.email_consents e where e.user_id = p.id order by e.id desc limit 1) c on true
  where c.granted and p.email <> ''
    and not exists (select 1 from public.member_blocks b where b.user_id = p.id)
  order by p.id
$$;

create function public.record_unsubscribe(member uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.email_consents (user_id, granted, source)
  select id, false, 'unsubscribe link' from auth.users where id = member
$$;

revoke execute on function public.is_blocked(), public.is_staff(), public.set_blocked(uuid, boolean),
  public.remove_member(uuid), public.publish_announcement(uuid), public.unpublish_announcement(uuid),
  public.mail_recipients(), public.record_unsubscribe(uuid) from public, anon, authenticated;
grant execute on function public.is_blocked(), public.is_staff(), public.set_blocked(uuid, boolean),
  public.remove_member(uuid), public.publish_announcement(uuid), public.unpublish_announcement(uuid) to authenticated;
grant execute on function public.mail_recipients(), public.record_unsubscribe(uuid) to service_role;
