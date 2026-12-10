// Checks the access rules against a real Postgres running in memory (PGlite).
// The few things Supabase provides (auth.users, auth.uid(), roles) are imitated here.
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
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
for (const file of ["0001_signin_roles.sql", "0002_blocking_announcements.sql", "0003_server_access.sql"]) {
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
