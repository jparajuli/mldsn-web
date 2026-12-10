-- Stage 2: writing, reviewing and publishing blog posts.
-- Run once in the Supabase SQL editor, after 0003. Contains no member data and no secrets.

-- Who may write -------------------------------------------------------------------

create table public.post_writers (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.post_writers enable row level security;
revoke all on public.post_writers from anon, authenticated;
grant select on public.post_writers to authenticated;
create policy "own or admin reads" on public.post_writers
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Organisers and admins can always write; members only if an admin allows it.
create function public.can_write() returns boolean
language sql stable security definer set search_path = '' as $$
  select not public.is_blocked()
     and (public.is_staff() or exists (select 1 from public.post_writers where user_id = auth.uid()))
$$;

create function public.set_writer(target uuid, allowed boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can choose writers'; end if;
  if allowed then
    insert into public.post_writers (user_id) values (target) on conflict do nothing;
  else
    delete from public.post_writers where user_id = target;
  end if;
  insert into public.activity_log (actor, action, target)
  values (auth.uid(), case when allowed then 'writing allowed' else 'writing removed' end, target);
end $$;

-- Working copies --------------------------------------------------------------------

create table public.posts (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid default auth.uid() references auth.users (id) on delete cascade,
  slug        text not null default '',  -- the address, fixed at first publication
  title       text not null default '' check (char_length(title) <= 200),
  excerpt     text not null default '' check (char_length(excerpt) <= 600),
  tags        text[] not null default '{}' check (cardinality(tags) <= 6 and char_length(array_to_string(tags, ',')) <= 200),
  author_name text not null default '' check (char_length(author_name) <= 120),
  author_role text not null default '' check (char_length(author_role) <= 160),
  body        text not null default '' check (char_length(body) <= 100000),
  image       text not null default '' check (image = '' or (image ~ '^(https://|/)[^[:space:]"<>]+$' and char_length(image) <= 500)),
  image_alt   text not null default '' check (char_length(image_alt) <= 300),
  status      text not null default 'draft' check (status in ('draft', 'submitted', 'returned', 'published')),
  note        text not null default '' check (char_length(note) <= 2000), -- from the reviewer
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid
);
create unique index posts_slug on public.posts (slug) where slug <> '';

-- What visitors see. Separate from the working copy, so edits stay private until published.
create table public.published_posts (
  slug        text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  post_id     uuid references public.posts (id) on delete set null,
  title       text not null,
  excerpt     text not null,
  tags        text[] not null,
  author_name text not null,
  author_role text not null,
  body        text not null,
  image       text not null,
  image_alt   text not null,
  date        text not null,
  sort        bigint not null,
  publish_at  timestamptz not null,
  built       boolean not null default false  -- has the site been rebuilt since it became due
);

-- Addresses already used by posts kept as files in the website.
create table public.file_slugs (slug text primary key);
insert into public.file_slugs values
  ('agentic-ai-startup-concepts'), ('ai-chips-nvidia-explained'), ('demystifying-apis-2026'), ('kaggle'),
  ('linear-algebra'), ('llm-journey'), ('probability-part-ii'), ('probability');

create table public.site_settings (key text primary key, value text not null);

alter table public.posts           enable row level security;
alter table public.published_posts enable row level security;
alter table public.file_slugs      enable row level security;
alter table public.site_settings   enable row level security;
revoke all on public.posts, public.published_posts, public.file_slugs, public.site_settings from anon, authenticated;

grant select, delete on public.posts to authenticated;
grant insert (title, excerpt, tags, author_name, author_role, body, image, image_alt) on public.posts to authenticated;
grant update (title, excerpt, tags, author_name, author_role, body, image, image_alt) on public.posts to authenticated;
grant select on public.published_posts to anon, authenticated;

create policy "author or staff reads" on public.posts for select to authenticated
  using ((author_id = auth.uid() and not public.is_blocked()) or public.is_staff());
create policy "writers start posts" on public.posts for insert to authenticated
  with check (public.can_write() and author_id = auth.uid());
-- While a post waits for review only staff can change it.
create policy "author or staff edits" on public.posts for update to authenticated
  using ((author_id = auth.uid() and public.can_write() and status <> 'submitted') or public.is_staff())
  with check ((author_id = auth.uid() and public.can_write()) or public.is_staff());
create policy "author deletes unpublished, staff any" on public.posts for delete to authenticated
  using ((author_id = auth.uid() and public.can_write() and status in ('draft', 'returned') and slug = '') or public.is_staff());

create policy "visitors read what is due" on public.published_posts for select to anon
  using (publish_at <= now());
create policy "signed in read what is due, staff all" on public.published_posts for select to authenticated
  using (publish_at <= now() or public.is_staff());

create function public.post_touched() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.title, new.excerpt, new.tags, new.author_name, new.author_role, new.body, new.image, new.image_alt)
     is distinct from
     (old.title, old.excerpt, old.tags, old.author_name, old.author_role, old.body, old.image, old.image_alt) then
    new.updated_at := clock_timestamp();
    new.updated_by := auth.uid();
    if old.status = 'published' then new.status := 'draft'; end if; -- changes need publishing again
  end if;
  return new;
end $$;
create trigger posts_touched before update on public.posts for each row execute function public.post_touched();

-- Rebuilding the website --------------------------------------------------------------

-- Asks Vercel to rebuild, if a deploy hook has been saved (see 0005).
create function public.request_rebuild() returns void
language plpgsql security definer set search_path = '' as $$
declare hook text;
begin
  select value into hook from public.site_settings where key = 'deploy_hook';
  if hook is not null and to_regnamespace('net') is not null then
    execute 'select net.http_post(url := $1)' using hook;
  end if;
end $$;

-- For posts scheduled ahead: run every few minutes (see 0005).
create function public.publish_due() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.published_posts set built = true where not built and publish_at <= now();
  if found then perform public.request_rebuild(); end if;
end $$;

-- Review and publication ----------------------------------------------------------------

create function public.check_complete(p public.posts) returns void
language plpgsql set search_path = '' as $$
begin
  if btrim(p.title) = '' or btrim(p.excerpt) = '' or btrim(p.body) = '' or btrim(p.author_name) = '' or cardinality(p.tags) = 0 then
    raise exception 'Add a title, a short summary, a topic, the author name and some text first';
  end if;
end $$;

create function public.submit_post(post uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.posts;
begin
  select * into p from public.posts where id = post for update;
  if p.id is null or not (public.can_write() and (p.author_id = auth.uid() or public.is_staff())) then
    raise exception 'This is not your post';
  end if;
  if p.status not in ('draft', 'returned') then raise exception 'It is not a draft'; end if;
  perform public.check_complete(p);
  update public.posts set status = 'submitted', note = '' where id = post;
end $$;

create function public.withdraw_post(post uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.posts set status = 'draft'
  where id = post and status = 'submitted' and (author_id = auth.uid() or public.is_staff()) and public.can_write();
  if not found then raise exception 'It is not waiting for review'; end if;
end $$;

create function public.return_post(post uuid, comment text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Only organisers can review'; end if;
  if btrim(comment) = '' then raise exception 'Say what should change'; end if;
  update public.posts set status = 'returned', note = comment where id = post and status = 'submitted';
  if not found then raise exception 'It is not waiting for review'; end if;
end $$;

create function public.publish_post(post uuid, seen timestamptz, at timestamptz default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  p public.posts;
  live public.published_posts;
  due timestamptz;
  address text;
  base text;
  n int := 1;
begin
  if not public.is_staff() then raise exception 'Only organisers can publish'; end if;
  perform pg_advisory_xact_lock(hashtext('publish'));
  select * into p from public.posts where id = post for update;
  if p.id is null then raise exception 'No such post'; end if;
  -- Publish exactly the text the reviewer looked at.
  if p.updated_at is distinct from seen then raise exception 'The post changed while you were reviewing it'; end if;
  perform public.check_complete(p);

  address := p.slug;
  if address = '' then
    base := btrim(regexp_replace(lower(p.title), '[^a-z0-9]+', '-', 'g'), '-');
    base := btrim(left(base, 80), '-');
    if base = '' then base := 'post'; end if;
    address := base;
    while exists (select 1 from public.posts where slug = address)
       or exists (select 1 from public.published_posts where slug = address)
       or exists (select 1 from public.file_slugs where slug = address) loop
      n := n + 1;
      address := base || '-' || n;
    end loop;
  end if;

  select * into live from public.published_posts where slug = address;
  if live.slug is not null and live.publish_at <= now() then
    if at > now() then raise exception 'This post is already live, so changes cannot be scheduled'; end if;
    due := live.publish_at;
  else
    due := coalesce(at, now());
  end if;

  insert into public.published_posts as pp
    (slug, post_id, title, excerpt, tags, author_name, author_role, body, image, image_alt, date, sort, publish_at, built)
  values (address, p.id, p.title, p.excerpt, p.tags, p.author_name, p.author_role, p.body, p.image, p.image_alt,
          to_char(due at time zone 'Asia/Kathmandu', 'FMMonth FMDD, YYYY'), -extract(epoch from due)::bigint, due, due <= now())
  on conflict (slug) do update set
    post_id = excluded.post_id, title = excluded.title, excerpt = excluded.excerpt, tags = excluded.tags,
    author_name = excluded.author_name, author_role = excluded.author_role, body = excluded.body,
    image = excluded.image, image_alt = excluded.image_alt, publish_at = excluded.publish_at, built = excluded.built,
    -- an edited post keeps its date and place in the list
    date = case when pp.publish_at <= now() then pp.date else excluded.date end,
    sort = case when pp.publish_at <= now() then pp.sort else excluded.sort end;

  update public.posts set status = 'published', slug = address, note = '' where id = post;
  insert into public.activity_log (actor, action, details)
  values (auth.uid(), 'post published', jsonb_build_object('post', post, 'slug', address, 'at', due));
  if due <= now() then perform public.request_rebuild(); end if;
  return address;
end $$;

create function public.unpublish_post(address text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Only organisers can do this'; end if;
  delete from public.published_posts where slug = address;
  if not found then raise exception 'It is not published'; end if;
  update public.posts set status = 'draft' where slug = address;
  insert into public.activity_log (actor, action, details)
  values (auth.uid(), 'post taken down', jsonb_build_object('slug', address));
  perform public.request_rebuild();
end $$;

-- Start editing a post that is kept as a file. Its text is copied unchanged.
create function public.import_post(address text, title text, excerpt text, tags text[], author_name text,
  author_role text, body text, date text, sort bigint) returns uuid
language plpgsql security definer set search_path = '' as $$
declare made uuid;
begin
  if not public.is_staff() then raise exception 'Only organisers can do this'; end if;
  if not exists (select 1 from public.file_slugs f where f.slug = address) then raise exception 'No such post'; end if;
  select p.id into made from public.posts p where p.slug = address;
  if made is not null then return made; end if;
  insert into public.posts (author_id, slug, title, excerpt, tags, author_name, author_role, body, status)
  values (null, address, title, excerpt, tags, author_name, author_role, body, 'published') returning id into made;
  insert into public.published_posts
  values (address, made, title, excerpt, tags, author_name, author_role, body, '', '', date, sort, now(), true);
  return made;
end $$;

revoke execute on function public.can_write(), public.set_writer(uuid, boolean), public.post_touched(),
  public.request_rebuild(), public.publish_due(), public.check_complete(public.posts), public.submit_post(uuid),
  public.withdraw_post(uuid), public.return_post(uuid, text), public.publish_post(uuid, timestamptz, timestamptz),
  public.unpublish_post(text), public.import_post(text, text, text, text[], text, text, text, text, bigint)
  from public, anon, authenticated;
grant execute on function public.can_write(), public.set_writer(uuid, boolean), public.submit_post(uuid),
  public.withdraw_post(uuid), public.return_post(uuid, text), public.publish_post(uuid, timestamptz, timestamptz),
  public.unpublish_post(text), public.import_post(text, text, text, text[], text, text, text, text, bigint)
  to authenticated;

-- Pictures --------------------------------------------------------------------------------

-- Public to read (they appear on the website); writers add to their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "writers add pictures" on storage.objects for insert to authenticated
  with check (bucket_id = 'post-images' and public.can_write() and (storage.foldername(name))[1] = auth.uid()::text);
create policy "staff see and remove pictures" on storage.objects for select to authenticated
  using (bucket_id = 'post-images' and public.is_staff());
create policy "staff delete pictures" on storage.objects for delete to authenticated
  using (bucket_id = 'post-images' and public.is_staff());
