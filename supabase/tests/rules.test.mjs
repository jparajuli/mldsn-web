// Checks the access rules against a real Postgres running in memory (PGlite).
// The few things Supabase provides (auth.users, auth.uid(), roles) are imitated here.
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
  create table storage.objects (id serial, bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema storage to anon, authenticated;
  grant all on storage.objects to anon, authenticated;
  grant usage on sequence storage.objects_id_seq to authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated;
  -- Older Supabase projects grant everything on new public tables; the migrations must undo that
  -- for visitors and members. Newer ones give the server nothing, so the migrations must grant it.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`);
for (const file of ["0001_signin_roles.sql", "0002_blocking_announcements.sql", "0003_server_access.sql", "0004_posts.sql", "0006_events.sql", "0008_certificates.sql"]) {
  await db.exec(fs.readFileSync(new URL(`../migrations/${file}`, import.meta.url), "utf8"));
}

const ADMIN = "00000000-0000-0000-0000-00000000000a";
const ANU = "00000000-0000-0000-0000-00000000000b";
const BIR = "00000000-0000-0000-0000-00000000000c";
for (const [id, name] of [[ADMIN, "Admin"], [ANU, "Anu"], [BIR, "Bir"]]) {
  await db.query("insert into auth.users values ($1, $2, $3)", [id, `${name.toLowerCase()}@example.com`, { full_name: name }]);
}
await db.query("update public.member_roles set role = 'admin' where user_id = $1", [ADMIN]);

async function as(uid, sql, params) {
  await db.exec(`reset role; select set_config('test.uid', '${uid ?? ""}', false); set role ${uid ? "authenticated" : "anon"};`);
  try { return await db.query(sql, params); } finally { await db.exec("reset role"); }
}

test("a new sign-in gets a profile and the member role", async () => {
  const { rows } = await as(ANU, "select email, full_name, role from profiles p join member_roles r on r.user_id = p.id");
  assert.deepEqual(rows, [{ email: "anu@example.com", full_name: "Anu", role: "member" }]);
});

test("signed-out visitors can read and do nothing", async () => {
  for (const sql of ["select * from profiles", "select * from member_roles", "select * from email_consents",
    "select * from activity_log", "select set_email_consent(true)", "select delete_my_account()", "select is_admin()"]) {
    await assert.rejects(as(null, sql), /permission denied/, sql);
  }
});

test("a member sees only their own records", async () => {
  assert.equal((await as(ANU, "select * from profiles")).rows.length, 1);
  assert.equal((await as(ANU, "select * from member_roles")).rows.length, 1);
  assert.equal((await as(ANU, "select * from activity_log")).rows.length, 0);
});

test("a member can edit their own details and nobody else's", async () => {
  assert.equal((await as(ANU, "update profiles set organisation = 'Lab' where id = $1", [ANU])).affectedRows, 1);
  assert.equal((await as(ANU, "update profiles set organisation = 'x' where id = $1", [BIR])).affectedRows, 0);
});

test("a member cannot give themselves a role, change email, or add rows", async () => {
  await assert.rejects(as(ANU, "update member_roles set role = 'admin' where user_id = $1", [ANU]), /permission denied/);
  await assert.rejects(as(ANU, "select set_role($1, 'admin')", [ANU]), /Only an admin/);
  await assert.rejects(as(ANU, "update profiles set email = 'x@example.com'"), /permission denied/);
  await assert.rejects(as(ANU, "insert into email_consents (user_id, granted, source) values ($1, true, 'x')", [BIR]), /permission denied/);
  await assert.rejects(as(ANU, "insert into activity_log (action) values ('x')"), /permission denied/);
  await assert.rejects(as(ANU, "delete from profiles"), /permission denied/);
  await assert.rejects(as(ANU, "select log_member_export(1)"), /Only an admin/);
});

test("unsafe profile links are refused", async () => {
  await assert.rejects(as(ANU, "update profiles set profile_url = 'javascript:alert(1)' where id = $1", [ANU]), /check constraint/);
});

test("email consent is recorded as a history", async () => {
  await as(ANU, "select set_email_consent(true)");
  await as(ANU, "select set_email_consent(false)");
  assert.deepEqual((await as(ANU, "select granted from email_consents order by id")).rows.map(r => r.granted), [true, false]);
  assert.equal((await as(BIR, "select * from email_consents")).rows.length, 0);
});

test("an admin sees everyone, changes roles, and it is logged", async () => {
  assert.equal((await as(ADMIN, "select * from profiles")).rows.length, 3);
  await as(ADMIN, "select set_role($1, 'organiser')", [BIR]);
  assert.equal((await as(BIR, "select role from member_roles")).rows[0].role, "organiser");
  assert.equal((await as(BIR, "select * from profiles")).rows.length, 1, "an organiser has no member list");
  assert.equal((await as(ADMIN, "select * from activity_log where action = 'role changed'")).rows.length, 1);
  await assert.rejects(as(ADMIN, "select set_role($1, 'owner')", [BIR]), /check constraint/);
});

test("the last admin cannot be removed", async () => {
  await assert.rejects(as(ADMIN, "select set_role($1, 'member')", [ADMIN]), /at least one admin/);
  await assert.rejects(as(ADMIN, "select delete_my_account()"), /only admin/);
});

test("deleting an account removes that person's records only", async () => {
  await as(ANU, "select delete_my_account()");
  for (const table of ["profiles", "member_roles"]) {
    const ids = (await as(ADMIN, `select * from ${table}`)).rows.map(r => r.id ?? r.user_id).sort();
    assert.deepEqual(ids, [ADMIN, BIR], table);
  }
  assert.equal((await as(ADMIN, "select * from email_consents")).rows.length, 0);
});

// Stage 3. At this point ADMIN and BIR (organiser) remain.
const CHA = "00000000-0000-0000-0000-00000000000d";
const addCha = () => db.query("insert into auth.users values ($1, 'Cha@Example.com', '{}')", [CHA]);
const server = async (sql, params) => {
  await db.exec("reset role; set role service_role");
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
};

test("only an admin can block or remove, and never themselves", async () => {
  await addCha();
  await assert.rejects(as(BIR, "select set_blocked($1, true)", [CHA]), /Only an admin/);
  await assert.rejects(as(BIR, "select remove_member($1)", [CHA]), /Only an admin/);
  await assert.rejects(as(ADMIN, "select set_blocked($1, true)", [ADMIN]), /yourself/);
  await assert.rejects(as(ADMIN, "select remove_member($1)", [ADMIN]), /your own account/);
  await assert.rejects(as(null, "select set_blocked($1, true)", [CHA]), /permission denied/);
  await assert.rejects(as(CHA, "insert into member_blocks (user_id) values ($1)", [BIR]), /permission denied/);
});

test("a blocked person loses their role, cannot edit or opt in, but can leave", async () => {
  await as(ADMIN, "select set_role($1, 'organiser')", [CHA]);
  await as(CHA, "select set_email_consent(true)");
  assert.equal((await server("select email from mail_recipients()")).map(r => r.email).includes("cha@example.com"), true);
  await as(ADMIN, "select set_blocked($1, true)", [CHA]);
  assert.equal((await as(CHA, "select role from member_roles")).rows[0].role, "member");
  assert.equal((await as(CHA, "select is_blocked() b")).rows[0].b, true);
  assert.equal((await as(CHA, "update profiles set phone = '1' where id = $1", [CHA])).affectedRows, 0);
  await assert.rejects(as(CHA, "select set_email_consent(true)"), /blocked/);
  await assert.rejects(as(ADMIN, "select set_role($1, 'admin')", [CHA]), /Unblock/);
  assert.deepEqual(await server("select email from mail_recipients()"), [], "blocked people are not emailed");
  await as(ADMIN, "select set_blocked($1, false)", [CHA]);
  assert.equal((await as(CHA, "update profiles set phone = '1' where id = $1", [CHA])).affectedRows, 1);
  await as(ADMIN, "select set_blocked($1, true)", [CHA]);
  await as(CHA, "select set_email_consent(false)");
  await as(CHA, "select delete_my_account()");
});

test("an admin can remove a member and their records", async () => {
  await addCha();
  await as(ADMIN, "select remove_member($1)", [CHA]);
  assert.equal((await db.query("select * from profiles where id = $1", [CHA])).rows.length, 0);
  assert.equal((await as(ADMIN, "select * from activity_log where action = 'member removed'")).rows.length, 1);
});

test("members and visitors cannot write announcements or reach the mailing list", async () => {
  await addCha();
  await assert.rejects(as(CHA, "insert into announcements (title, body) values ('a', 'b')"), /row-level security/);
  await assert.rejects(as(null, "insert into announcements (title, body) values ('a', 'b')"), /permission denied/);
  for (const who of [null, CHA, ADMIN]) {
    for (const sql of ["select * from mail_recipients()", "select * from mail_contacts", `select record_unsubscribe('${CHA}')`]) {
      await assert.rejects(as(who, sql), /permission denied/, sql);
    }
  }
});

test("a draft is private until published, and cannot be edited afterwards", async () => {
  const { rows: [{ id }] } = await as(BIR, "insert into announcements (title, body, send_email) values ('Hello', 'Text', false) returning id");
  assert.equal((await as(null, "select id, title from announcements")).rows.length, 0);
  assert.equal((await as(CHA, "select * from announcements")).rows.length, 0);
  await assert.rejects(as(BIR, "update announcements set status = 'sent' where id = $1", [id]), /permission denied/);
  await assert.rejects(as(CHA, "select publish_announcement($1)", [id]), /Only organisers/);
  await as(BIR, "select publish_announcement($1)", [id]);
  assert.equal((await as(null, "select id, title from announcements")).rows.length, 1);
  await assert.rejects(as(null, "select created_by from announcements"), /permission denied/);
  assert.equal((await as(BIR, "update announcements set title = 'x' where id = $1", [id])).affectedRows, 0);
  assert.equal((await as(BIR, "delete from announcements where id = $1", [id])).affectedRows, 0);
  await as(BIR, "select unpublish_announcement($1)", [id]);
  assert.equal((await as(null, "select id from announcements")).rows.length, 0);
});

test("bad links are refused and only one email send can run at a time", async () => {
  await assert.rejects(as(BIR, "insert into announcements (title, body, link) values ('a', 'b', 'javascript:alert(1)')"), /check constraint/);
  await db.query("insert into announcements (title, body, status) values ('one', 'b', 'preparing')");
  await assert.rejects(db.query("insert into announcements (title, body, status) values ('two', 'b', 'preparing')"), /one_send_at_a_time/);
});

test("the server can do what sending needs, and no more", async () => {
  await server("select role from member_roles");
  await server("select * from announcements where status = 'draft'");
  await server("update announcements set status = status where false");
  await server("insert into mail_contacts values ('t@example.com', $1, 1) on conflict (email) do update set consent_id = 2", [CHA]);
  await server("select * from mail_contacts");
  await server("delete from mail_contacts");
  await server("insert into activity_log (action) values ('announcement sent')");
  await server("select record_unsubscribe($1)", [CHA]);
  await assert.rejects(server("select * from profiles"), /permission denied/);
  await assert.rejects(server("delete from announcements"), /permission denied/);
});

// Writing posts. ADMIN is an admin, BIR an organiser, CHA a plain member.
const DAN = "00000000-0000-0000-0000-00000000000e";
const full = "title = 'My First Post!', excerpt = 'Short', tags = '{Learning}', author_name = 'Cha', body = 'Text'";
let postId;
const row = async (uid = ADMIN) => (await as(uid, "select * from posts where id = $1", [postId])).rows[0];

test("a member cannot write until an admin allows it", async () => {
  await db.query("insert into auth.users values ($1, 'dan@example.com', '{}')", [DAN]);
  await assert.rejects(as(CHA, "insert into posts (title) values ('x')"), /row-level security/);
  await assert.rejects(as(CHA, "select set_writer($1, true)", [CHA]), /Only an admin/);
  await assert.rejects(as(BIR, "select set_writer($1, true)", [CHA]), /Only an admin/);
  await assert.rejects(as(CHA, "insert into post_writers values ($1)", [CHA]), /permission denied/);
  await as(ADMIN, "select set_writer($1, true)", [CHA]);
  postId = (await as(CHA, "insert into posts (title) values ('x') returning id")).rows[0].id;
});

test("a draft is private to its author and organisers", async () => {
  assert.equal((await as(DAN, "select * from posts")).rows.length, 0);
  await assert.rejects(as(null, "select * from posts"), /permission denied/);
  assert.equal((await as(DAN, "update posts set title = 'y'")).affectedRows, 0);
  assert.equal((await as(DAN, "delete from posts")).affectedRows, 0);
  assert.equal((await as(BIR, "select * from posts")).rows.length, 1);
});

test("an author cannot publish or change status by themselves", async () => {
  await assert.rejects(as(CHA, "update posts set status = 'published'"), /permission denied/);
  await assert.rejects(as(CHA, "update posts set slug = 'x'"), /permission denied/);
  await assert.rejects(as(CHA, "insert into published_posts (slug) values ('x')"), /permission denied/);
  await assert.rejects(as(CHA, "select publish_post($1, now())", [postId]), /Only organisers/);
  await assert.rejects(as(CHA, "select request_rebuild()"), /permission denied/);
  await assert.rejects(as(CHA, "select * from site_settings"), /permission denied/);
});

test("submit, send back, resubmit", async () => {
  await assert.rejects(as(CHA, "select submit_post($1)", [postId]), /Add a title/);
  await as(CHA, `update posts set ${full} where id = $1`, [postId]);
  await assert.rejects(as(DAN, "select submit_post($1)", [postId]), /not your post/);
  await as(CHA, "select submit_post($1)", [postId]);
  assert.equal((await as(CHA, "update posts set body = 'sneaky' where id = $1", [postId])).affectedRows, 0, "locked in review");
  await assert.rejects(as(CHA, "select return_post($1, 'x')", [postId]), /Only organisers/);
  await as(BIR, "select return_post($1, 'Add a source')", [postId]);
  assert.equal((await row(CHA)).note, "Add a source");
  await as(CHA, "update posts set body = 'Better' where id = $1", [postId]);
  await as(CHA, "select submit_post($1)", [postId]);
});

test("an organiser can correct it, and publishes exactly what they saw", async () => {
  const before = (await row(BIR)).updated_at;
  await as(BIR, "update posts set body = 'Checked text' where id = $1", [postId]);
  await assert.rejects(as(BIR, "select publish_post($1, $2)", [postId, before]), /changed while/);
  // timestamps keep microseconds, which JavaScript dates drop
  const slug = (await as(BIR, "select publish_post(id, updated_at) s from posts where id = $1", [postId])).rows[0].s;
  assert.equal(slug, "my-first-post");
  const seen = (await as(null, "select slug, body, date from published_posts")).rows;
  assert.equal(seen[0].body, "Checked text");
  assert.match(seen[0].date, /^[A-Z][a-z]+ \d{1,2}, \d{4}$/);
});

test("editing a published post changes nothing for visitors until published again", async () => {
  await as(CHA, "update posts set body = 'New idea' where id = $1", [postId]);
  assert.equal((await row()).status, "draft");
  assert.equal((await as(null, "select body from published_posts")).rows[0].body, "Checked text");
  assert.equal((await as(CHA, "delete from posts where id = $1", [postId])).affectedRows, 0, "an author cannot delete a published post");
  await as(CHA, "select submit_post($1)", [postId]);
  await assert.rejects(as(BIR, "select publish_post(id, updated_at, now() + interval '1 day') from posts where id = $1", [postId]), /already live/);
  await as(BIR, "select publish_post(id, updated_at) from posts where id = $1", [postId]);
  assert.deepEqual((await as(null, "select slug, body from published_posts")).rows, [{ slug: "my-first-post", body: "New idea" }]);
});

test("scheduled posts stay hidden until due, and addresses never collide", async () => {
  const id = (await as(BIR, "insert into posts default values returning id")).rows[0].id;
  await as(BIR, "update posts set title = 'Kaggle', excerpt = 'e', tags = '{a}', author_name = 'B', body = 'b' where id = $1", [id]);
  const slug = (await as(BIR, "select publish_post(id, updated_at, now() + interval '1 day') s from posts where id = $1", [id])).rows[0].s;
  assert.equal(slug, "kaggle-2", "does not take over the address of a post kept as a file");
  assert.equal((await as(null, "select * from published_posts where slug = 'kaggle-2'")).rows.length, 0);
  assert.equal((await as(CHA, "select * from published_posts where slug = 'kaggle-2'")).rows.length, 0);
  assert.equal((await as(BIR, "select * from published_posts where slug = 'kaggle-2'")).rows.length, 1);
  await db.query("update published_posts set publish_at = now() - interval '1 minute' where slug = 'kaggle-2'");
  await db.query("select publish_due()");
  assert.equal((await as(null, "select * from published_posts where slug = 'kaggle-2'")).rows.length, 1);
});

test("take down, import an existing post, and pictures", async () => {
  await assert.rejects(as(CHA, "select unpublish_post('my-first-post')"), /Only organisers/);
  await as(BIR, "select unpublish_post('my-first-post')");
  assert.equal((await as(null, "select * from published_posts where slug = 'my-first-post'")).rows.length, 0);
  const imp = "select import_post('kaggle', 'K', 'e', '{Learning}', 'MLDSN', '', E'Line  one\\n\\n## Two', '2020', 8)";
  await assert.rejects(as(CHA, imp), /Only organisers/);
  await as(BIR, imp);
  await as(BIR, imp);
  assert.deepEqual((await as(null, "select body, date, sort::int from published_posts where slug = 'kaggle'")).rows, [{ body: "Line  one\n\n## Two", date: "2020", sort: 8 }]);
  const add = (uid, name) => as(uid, "insert into storage.objects (bucket_id, name) values ('post-images', $1)", [name]);
  await add(CHA, `${CHA}/a.webp`);
  await assert.rejects(add(CHA, `${BIR}/a.webp`), /row-level security/);
  await assert.rejects(add(DAN, `${DAN}/a.webp`), /row-level security/);
});

test("a blocked writer loses access, and published posts outlive an account", async () => {
  await as(CHA, "select submit_post($1)", [postId]);
  await as(BIR, "select publish_post(id, updated_at) from posts where id = $1", [postId]);
  await as(ADMIN, "select set_blocked($1, true)", [CHA]);
  assert.equal((await as(CHA, "select * from posts")).rows.length, 0);
  await assert.rejects(as(CHA, "insert into posts (title) values ('x')"), /row-level security/);
  await as(ADMIN, "select remove_member($1)", [CHA]);
  assert.equal((await db.query("select * from posts where id = $1", [postId])).rows.length, 0);
  assert.equal((await as(null, "select * from published_posts where slug = 'my-first-post'")).rows.length, 1);
});

// Events --------------------------------------------------------------------

const asServer = async (sql, params) => {
  await db.exec("reset role; set role service_role;");
  try { return await db.query(sql, params); } finally { await db.exec("reset role"); }
};
const value = async (run, sql, params) => Object.values((await run).rows[0] ?? {})[0];
const member = uid => (sql, params) => as(uid, sql, params);
const ESHA = "00000000-0000-0000-0000-0000000000e1";
const FERI = "00000000-0000-0000-0000-0000000000f1";
let EVENT;

test("the sample webinar is a draft that only organisers see", async () => {
  for (const [id, name] of [[ESHA, "Esha"], [FERI, "Feri"]]) {
    await db.query("insert into auth.users values ($1, $2, $3)", [id, `${name}@Example.com`, { full_name: name }]);
  }
  assert.equal((await as(null, "select * from events")).rows.length, 0);
  assert.equal((await as(ESHA, "select * from events")).rows.length, 0);
  const { rows } = await as(ADMIN, "select id, status from events where slug = 'agentic-ai-systems-that-act'");
  assert.equal(rows[0].status, "draft");
  EVENT = rows[0].id;
});

test("only organisers edit and publish, and publishing needs a future date", async () => {
  await assert.rejects(as(ESHA, "select set_event_status($1, 'published')", [EVENT]), /Only organisers/);
  await assert.rejects(as(ESHA, "insert into events (slug) values ('mine')"), /row-level security/);
  await assert.rejects(as(ADMIN, "update events set status = 'published' where id = $1", [EVENT]), /permission denied/);
  await assert.rejects(as(ADMIN, "select set_event_status($1, 'published')", [EVENT]), /date and time/);
  await as(ADMIN, "insert into event_sessions (event_id, starts_at, minutes) values ($1, now() + interval '30 days', 50)", [EVENT]);
  await assert.rejects(as(ADMIN, "update event_sessions set minutes = 90"), /check constraint/);
  await as(ADMIN, "insert into event_links values ($1, 'https://meet.google.com/abc-defg-hij')", [EVENT]);
  await as(ADMIN, "update events set online_seats = 1 where id = $1", [EVENT]);
  await as(ADMIN, "select set_event_status($1, 'published')", [EVENT]);
  assert.equal((await as(null, "select * from events")).rows.length, 1);
});

test("visitors and members cannot read the link, other registrations or the queue", async () => {
  for (const sql of ["select * from event_links", "select * from registrations", "select * from event_mail",
    "select guest_view(gen_random_uuid())", "select claim_mail(5)", "select take_seat(gen_random_uuid())"]) {
    await assert.rejects(as(null, sql), /permission denied/, sql);
  }
  assert.equal((await as(ESHA, "select * from event_links")).rows.length, 0);
  for (const sql of ["select guest_register(gen_random_uuid(), 'a', 'a@b.co', 'online', '')", "select claim_mail(5)", "select link_now(gen_random_uuid())"]) {
    await assert.rejects(as(ESHA, sql), /permission denied/, sql);
  }
  await assert.rejects(as(ESHA, "insert into registrations (event_id, name, email) values ($1, 'x', 'x@y.co')", [EVENT]), /permission denied/);
});

test("the last seat goes to one person and a cancellation moves the next one up", async () => {
  assert.equal(await value(member(ESHA)("select register_me($1, 'online', 'What is an agent?')", [EVENT])), "confirmed");
  assert.equal(await value(member(FERI)("select register_me($1, 'online')", [EVENT])), "waiting");
  assert.equal((await as(FERI, "select * from registrations")).rows.length, 1);
  assert.deepEqual((await as(null, "select * from seats_left($1)", [EVENT])).rows, [{ online: 0, room: 0 }]);
  await assert.rejects(as(FERI, "select register_me($1, 'room')", [EVENT]), /no room seats/);
  await as(ESHA, "select cancel_my_registration($1)", [EVENT]);
  assert.equal(await value(member(FERI)("select status from registrations")), "confirmed");
  assert.equal((await db.query("select count(*)::int n from event_mail where kind = 'promoted'")).rows[0].n, 1);
});

test("the meeting link appears only to a confirmed member, near the session", async () => {
  assert.equal(await value(member(FERI)("select meeting_link($1)", [EVENT])), null);
  await db.query("update event_sessions set starts_at = now() + interval '10 minutes' where event_id = $1", [EVENT]);
  assert.match(await value(member(FERI)("select meeting_link($1)", [EVENT])), /^https:\/\/meet/);
  assert.equal(await value(member(ESHA)("select meeting_link($1)", [EVENT])), null);
});

test("a guest holds a seat only after confirming, within limits", async () => {
  await db.query("update events set online_seats = 5 where id = $1", [EVENT]);
  const reg = await value(asServer("select guest_register($1, 'Guest One', 'Guest@Example.com', 'online', '')", [EVENT]));
  assert.equal((await asServer("select guest_view($1) v", [reg])).rows[0].v.status, "pending");
  assert.equal((await asServer("select guest_view($1) v", [reg])).rows[0].v.link, null);
  assert.equal(await value(asServer("select guest_confirm($1)", [reg])), "confirmed");
  assert.match((await asServer("select guest_view($1) v", [reg])).rows[0].v.link, /meet/);
  for (let i = 0; i < 2; i++) await asServer("select guest_register($1, 'x', 'guest@example.com', 'online', '')", [EVENT]);
  assert.equal(await value(asServer("select guest_register($1, 'x', 'guest@example.com', 'online', '')", [EVENT])), null);
  await asServer("select guest_cancel($1)", [reg]);
  for (let i = 0; i < 37; i++) await asServer("select guest_register($1, 'x', $2, 'online', '')", [EVENT, `g${i}@example.com`]);
  await assert.rejects(asServer("select guest_register($1, 'x', 'late@example.com', 'online', '')", [EVENT]), /Too many guest/);
  await assert.rejects(asServer("select guest_register($1, 'x', 'bad address', 'online', '')", [EVENT]), /Too many|check constraint/);
});

test("emails are handed out once, never more than 90 a day", async () => {
  const first = await value(asServer("select claim_mail(10)"));
  assert.equal(first.length, 10);
  assert.equal(first[0].kind, "confirm_link");
  await asServer("select mail_done($1)", [first[0].id]);
  const second = await value(asServer("select claim_mail(500)"));
  assert.ok(!second.some(m => first.some(f => f.id === m.id)));
  await db.exec("update event_mail set sent_at = now() where claimed_at is not null");
  await db.query("insert into event_mail (registration_id, kind, sent_at) select id, 'confirmed', now() from registrations, generate_series(1, 3) limit 90");
  assert.deepEqual(await value(asServer("select claim_mail(10)")), []);
});

test("only organisers choose the team, and a host sees the registrations", async () => {
  await assert.rejects(as(ESHA, "select team_add($1, 'esha@example.com', 'host')", [EVENT]), /Only organisers/);
  assert.equal((await as(ESHA, "select * from registrations")).rows.length, 1);
  assert.equal((await as(ESHA, "select * from team_list($1)", [EVENT])).rows.length, 0);
  await as(ADMIN, "select team_add($1, 'ESHA@example.com', 'host')", [EVENT]);
  assert.ok((await as(ESHA, "select * from registrations")).rows.length > 30);
  assert.equal((await as(ESHA, "select * from team_list($1)", [EVENT])).rows.length, 1);
  await assert.rejects(as(ESHA, "select * from event_team"), /permission denied/);
});

test("members get their guest registrations, and deleting the account removes them", async () => {
  const GITA = "00000000-0000-0000-0000-000000000091";
  await db.query("insert into auth.users values ($1, 'Gita@example.com', $2)", [GITA, { full_name: "Gita" }]);
  await db.query("insert into registrations (event_id, name, email, status) values ($1, 'Gita', 'gita@example.com', 'confirmed')", [EVENT]);
  await as(GITA, "select claim_my_registrations()");
  assert.equal((await as(GITA, "select * from registrations")).rows.length, 1);
  await assert.rejects(as(ADMIN, "select set_event_status($1, 'draft')", [EVENT]), /Cancel the event instead/);
  await as(GITA, "select delete_my_account()");
  assert.equal((await db.query("select count(*)::int n from registrations where email = 'gita@example.com'")).rows[0].n, 0);
});

test("cancelling an event queues a message to everyone with a place", async () => {
  await as(ADMIN, "select set_event_status($1, 'cancelled')", [EVENT]);
  assert.ok((await db.query("select count(*)::int n from event_mail where kind = 'cancelled'")).rows[0].n >= 1);
  await assert.rejects(as(FERI, "select register_me($1, 'online')", [EVENT]), /closed|confirmed/);
});

test("a certificate needs attendance, a finished event and a signatory", async () => {
  const HARI = "00000000-0000-0000-0000-000000000092";
  await db.query("insert into auth.users values ($1, 'hari@example.com', $2)", [HARI, { full_name: "Hari" }]);
  const id = (await db.query(`insert into events (slug, title, summary, status, speakers, signatory_name, signatory_title)
    values ('cert-test', 'Certificates', 's', 'published', '[{"name": "A Speaker"}]', '', '') returning id`)).rows[0].id;
  await db.query("insert into event_sessions (event_id, starts_at, minutes) values ($1, now() + interval '1 day', 50)", [id]);
  await as(HARI, "select register_me($1, 'online')", [id]);
  await as(HARI, "select i_joined($1)", [id]);
  assert.equal((await db.query("select count(*)::int n from attendance")).rows[0].n, 0, "too early to count");
  await db.query("update event_sessions set starts_at = now() - interval '5 minutes' where event_id = $1", [id]);
  await as(HARI, "select i_joined($1)", [id]);
  assert.equal((await as(HARI, "select * from attendance")).rows.length, 1);
  const mine = () => value(member(HARI)("select my_certificate($1)", [id]));
  assert.equal(await mine(), null, "not over");
  await db.query("update event_sessions set starts_at = now() - interval '2 hours' where event_id = $1", [id]);
  assert.equal(await mine(), null, "no signatory");
  await as(ADMIN, "update events set signatory_name = 'S Name', signatory_title = 'Chair' where id = $1", [id]);
  const code = await mine();
  assert.match(code, /^[0-9a-f]{32}$/);
  assert.equal(await mine(), code);
  const shown = (await as(null, "select certificate($1) c", [code])).rows[0].c;
  assert.deepEqual([shown.participant, shown.title, shown.speakers, shown.where, shown.signatory], ["Hari", "Certificates", "A Speaker", "online", "S Name"]);
  for (const sql of ["select * from certificates", "select issue_certificate(gen_random_uuid())", "select record_join(gen_random_uuid())"]) {
    await assert.rejects(as(HARI, sql), /permission denied/, sql);
  }
  const reg = (await db.query("select id from registrations where event_id = $1", [id])).rows[0].id;
  await assert.rejects(as(HARI, "select set_attended($1, true)", [reg]), /Only hosts/);
  await as(ADMIN, "select set_attended($1, false)", [reg]);
  assert.equal((await as(null, "select certificate($1) c", [code])).rows[0].c, null);
  assert.equal(await mine(), null);
  await as(ADMIN, "select set_attended($1, true)", [reg]);
  const again = await mine();
  await as(HARI, "select delete_my_account()");
  assert.equal((await as(null, "select certificate($1) c", [again])).rows[0].c, null);
});

test("a guest's certificate keeps the name after the registration is deleted", async () => {
  const id = (await db.query("select id from events where slug = 'cert-test'")).rows[0].id;
  const reg = (await db.query("insert into registrations (event_id, name, email, status) values ($1, 'Guest G', 'g@cert.example', 'confirmed') returning id", [id])).rows[0].id;
  await as(ADMIN, "select set_attended($1, true)", [reg]);
  const code = await value(asServer("select issue_certificate($1)", [reg]));
  await db.query("delete from registrations where id = $1", [reg]);
  assert.equal((await as(null, "select certificate($1) c", [code])).rows[0].c.participant, "Guest G");
});
