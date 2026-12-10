// Checks the access rules against a real Postgres running in memory (PGlite).
// The few things Supabase provides (auth.users, auth.uid(), roles) are imitated here.
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  -- Supabase grants everything on new public tables by default; the migration must undo that.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`);
await db.exec(fs.readFileSync(new URL("../migrations/0001_signin_roles.sql", import.meta.url), "utf8"));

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
