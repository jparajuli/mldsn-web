-- Stage 1: sign-in, profiles, roles and email consent.
-- Run once in the Supabase SQL editor. Contains no member data and no secrets.
--
-- Rule of thumb: the browser may only do what is granted at the bottom of each
-- section. Everything else (roles, consent, the log) goes through a function
-- that checks who is asking.

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null default '',
  full_name   text not null default '' check (char_length(full_name) <= 120),
  phone       text not null default '' check (char_length(phone) <= 40),
  organisation text not null default '' check (char_length(organisation) <= 160),
  job_title   text not null default '' check (char_length(job_title) <= 120),
  profile_url text not null default '' check (char_length(profile_url) <= 300 and (profile_url = '' or profile_url ~* '^https?://')),
  interests   text[] not null default '{}' check (cardinality(interests) <= 20 and char_length(array_to_string(interests, ',')) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.member_roles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'member' check (role in ('member', 'organiser', 'admin')),
  updated_at timestamptz not null default now()
);

-- One row per decision, never edited, so we can show when someone agreed or withdrew.
create table public.email_consents (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  granted    boolean not null,
  source     text not null,
  created_at timestamptz not null default now()
);

-- Holds account ids only, no names or addresses, so it survives account deletion.
create table public.activity_log (
  id      bigint generated always as identity primary key,
  actor   uuid,
  action  text not null,
  target  uuid,
  details jsonb not null default '{}',
  at      timestamptz not null default now()
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.member_roles where user_id = auth.uid() and role = 'admin')
$$;

-- Every new sign-in gets a profile and the "member" role.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  insert into public.member_roles (user_id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.handle_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;

create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function public.handle_email_change();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Access rules -------------------------------------------------------------

alter table public.profiles       enable row level security;
alter table public.member_roles   enable row level security;
alter table public.email_consents enable row level security;
alter table public.activity_log   enable row level security;

revoke all on public.profiles, public.member_roles, public.email_consents, public.activity_log from anon, authenticated;

grant select on public.profiles, public.member_roles, public.email_consents, public.activity_log to authenticated;
grant update (full_name, phone, organisation, job_title, profile_url, interests) on public.profiles to authenticated;

create policy "own profile or admin reads" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "own profile updates" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "own role or admin reads" on public.member_roles
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "own consent or admin reads" on public.email_consents
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "admin reads log" on public.activity_log
  for select to authenticated using (public.is_admin());

-- Actions ------------------------------------------------------------------

create function public.set_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare old_role text;
begin
  if not public.is_admin() then raise exception 'Only an admin can change roles'; end if;
  -- one change at a time, so two admins cannot demote each other at once
  perform pg_advisory_xact_lock(hashtext('member_roles'));
  select role into old_role from public.member_roles where user_id = target;
  if old_role is null then raise exception 'No such member'; end if;
  if old_role = 'admin' and new_role <> 'admin'
     and (select count(*) from public.member_roles where role = 'admin') <= 1 then
    raise exception 'There must always be at least one admin';
  end if;
  update public.member_roles set role = new_role, updated_at = now() where user_id = target;
  insert into public.activity_log (actor, action, target, details)
  values (auth.uid(), 'role changed', target, jsonb_build_object('from', old_role, 'to', new_role));
end $$;

create function public.set_email_consent(granted boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into public.email_consents (user_id, granted, source) values (auth.uid(), granted, 'account page');
end $$;

create function public.log_member_export(row_count integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can export members'; end if;
  insert into public.activity_log (actor, action, details)
  values (auth.uid(), 'members exported', jsonb_build_object('rows', row_count));
end $$;

create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  perform pg_advisory_xact_lock(hashtext('member_roles'));
  if public.is_admin() and (select count(*) from public.member_roles where role = 'admin') <= 1 then
    raise exception 'You are the only admin. Make someone else an admin first.';
  end if;
  insert into public.activity_log (actor, action, target) values (auth.uid(), 'account deleted', auth.uid());
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.is_admin(), public.handle_new_user(), public.handle_email_change(),
  public.set_role(uuid, text), public.set_email_consent(boolean), public.log_member_export(integer),
  public.delete_my_account() from public, anon, authenticated;
grant execute on function public.is_admin(), public.set_role(uuid, text), public.set_email_consent(boolean),
  public.log_member_export(integer), public.delete_my_account() to authenticated;
