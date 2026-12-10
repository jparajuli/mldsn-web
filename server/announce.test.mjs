// The sending code against imitations of the database and the mailing service.
import test from "node:test";
import assert from "node:assert/strict";
import { createHandler } from "./announce.js";
import { emailHtml } from "../src/lib/email.js";
import { plan } from "./plan.js";

const ID = "11111111-1111-1111-1111-111111111111";
const person = (n, extra = {}) => ({ user_id: `u${n}`, email: `p${n}@example.com`, full_name: `Person ${n}`, interests: [], consent_id: n, ...extra });

function world({ people = [person(1), person(2)], contacts = [], records = [], segment = [], role = "organiser", item = {}, refuse } = {}) {
  const w = {
    people, contacts: [...contacts], records: [...records], segment: new Set(segment), broadcasts: [], emails: [], unsubscribed: [], log: [],
    item: { id: ID, title: "Workshop <b>", body: "Line one\n\nLine two", link: "https://mldsnnepal.org/events", interest: "", show_on_site: true, send_email: true, status: "draft", ...item },
  };
  const reply = (data, status = 200) => ({ ok: status < 300, status, json: async () => data, text: async () => (data === null ? "" : JSON.stringify(data)) });
  w.fetch = async (url, { method = "GET", body, headers } = {}) => {
    const u = new URL(url);
    const data = body && JSON.parse(body);
    const p = decodeURIComponent(u.pathname);
    if (u.host === "db.test") {
      if (p === "/auth/v1/user") return headers.Authorization === "Bearer good" ? reply({ id: "me", email: "me@example.com" }) : reply({}, 401);
      assert.equal(headers.apikey, "sb_secret_x");
      assert.equal(headers.Authorization, undefined);
      if (p === "/rest/v1/member_roles") return reply([{ role }]);
      if (p === "/rest/v1/rpc/mail_recipients") {
        const at = Number(u.searchParams.get("offset"));
        return reply(w.people.slice(at, at + Number(u.searchParams.get("limit"))));
      }
      if (p === "/rest/v1/rpc/record_unsubscribe") { w.unsubscribed.push(data.member); w.people = w.people.filter(x => x.user_id !== data.member); return reply(null); }
      if (p === "/rest/v1/activity_log") { w.log.push(data); return reply(null); }
      if (p === "/rest/v1/mail_contacts") {
        if (method === "GET") return reply(w.records);
        const email = method === "DELETE" ? u.searchParams.get("email").slice(3) : data.email;
        w.records = w.records.filter(r => r.email !== email);
        if (method === "POST") w.records.push(data);
        return reply(null);
      }
      if (p === "/rest/v1/announcements") {
        if (method === "GET") return reply([{ ...w.item }]);
        if (u.searchParams.get("status") !== `eq.${w.item.status}`) return reply([]);
        Object.assign(w.item, data);
        return reply([w.item]);
      }
    }
    if (u.host === "api.resend.com") {
      if (p === "/segments") return reply({ data: [{ id: "seg", name: "MLDSN send" }], has_more: false });
      if (p === "/segments/seg/contacts") return reply({ data: w.contacts.filter(c => w.segment.has(c.email)), has_more: false });
      if (p === "/emails") { w.emails.push(data); return reply({ id: "e" }); }
      if (p === "/broadcasts") { if (refuse) return reply({ message: "domain not verified" }, 403); w.broadcasts.push({ ...data, to: [...w.segment].sort() }); return reply({ id: "b1" }); }
      if (p === "/contacts" && method === "GET") return reply({ data: w.contacts, has_more: false });
      if (p === "/contacts") { w.contacts.push({ id: data.email, email: data.email, unsubscribed: false }); w.segment.add(data.email); return reply({ id: "c" }); }
      const [, , email, sub] = p.split("/");
      if (sub === "segments") { method === "POST" ? w.segment.add(email) : w.segment.delete(email); return reply({}); }
      if (method === "DELETE") { w.contacts = w.contacts.filter(c => c.email !== email); w.segment.delete(email); return reply({}); }
      if (method === "PATCH") { Object.assign(w.contacts.find(c => c.email === email), data); return reply({}); }
    }
    throw new Error(`unexpected ${method} ${url}`);
  };
  w.call = async (action, { token = "good", budget = 40000 } = {}) => {
    const handler = createHandler({ env: { VITE_SUPABASE_URL: "https://db.test", SUPABASE_SECRET_KEY: "sb_secret_x", RESEND_API_KEY: "re_x" }, fetch: w.fetch, wait: async () => {}, budget, gap: 0 });
    const res = { setHeader() {}, status(s) { this.code = s; return this; }, json(d) { this.data = d; return this; } };
    await handler({ method: "POST", headers: { authorization: `Bearer ${token}` }, body: { action, id: ID } }, res);
    return res;
  };
  return w;
}

test("only signed-in organisers and admins can use it", async () => {
  assert.equal((await world().call("send", { token: "bad" })).code, 401);
  const w = world({ role: "member" });
  assert.equal((await w.call("send")).code, 403);
  assert.equal(w.broadcasts.length, 0);
});

test("a test email goes only to the person asking", async () => {
  const w = world();
  await w.call("test");
  assert.deepEqual(w.emails[0].to, ["me@example.com"]);
  assert.equal(w.item.status, "draft");
});

test("sends once, to exactly the chosen people, with an unsubscribe link", async () => {
  const w = world({ people: [person(1, { interests: ["AI"] }), person(2)], contacts: [{ id: "p2", email: "p2@example.com", unsubscribed: false }], segment: ["p2@example.com"], item: { interest: "AI" } });
  const res = await w.call("send");
  assert.deepEqual(res.data, { done: true, recipients: 1 });
  assert.deepEqual(w.broadcasts[0].to, ["p1@example.com"]);
  assert.match(w.broadcasts[0].html, /\{\{\{RESEND_UNSUBSCRIBE_URL\}\}\}/);
  assert.equal(w.item.status, "sent");
  assert.ok(w.item.published_at);
  assert.equal((await w.call("send")).code, 409);
  assert.equal(w.broadcasts.length, 1);
});

test("a long list is prepared over several turns before anything is sent", async () => {
  const w = world({ people: [person(1), person(2), person(3)] });
  assert.deepEqual((await w.call("send", { budget: -1 })).data, { done: false, remaining: 2 });
  assert.equal(w.broadcasts.length, 0);
  await w.call("send", { budget: -1 });
  assert.equal((await w.call("send", { budget: -1 })).data.done, true);
  assert.equal(w.broadcasts[0].to.length, 3);
});

test("someone who unsubscribed by email is not sent to, and it is recorded", async () => {
  const w = world({ contacts: [{ id: "p1", email: "p1@example.com", unsubscribed: true }], records: [{ email: "p1@example.com", user_id: "u1", consent_id: 1 }] });
  await w.call("send");
  assert.deepEqual(w.unsubscribed, ["u1"]);
  assert.deepEqual(w.broadcasts[0].to, ["p2@example.com"]);
});

test("agreeing again after unsubscribing works", () => {
  const p = person(1, { consent_id: 9 });
  const { ops, count } = plan({ everyone: [p], recipients: [p], records: [{ email: p.email, user_id: "u1", consent_id: 1 }], contacts: [{ email: p.email, unsubscribed: true }], segment: [] });
  assert.deepEqual(ops.map(o => o.do), ["resubscribe", "add"]);
  assert.equal(count, 1);
});

test("deleted or withdrawn people are removed from the mailing service", async () => {
  const w = world({ people: [person(2)], contacts: [{ id: "p1", email: "p1@example.com", unsubscribed: false }], records: [{ email: "p1@example.com", user_id: "u1", consent_id: 1 }], segment: ["p1@example.com"] });
  await w.call("send");
  assert.deepEqual(w.contacts.map(c => c.email), ["p2@example.com"]);
  assert.deepEqual(w.records.map(r => r.email), ["p2@example.com"]);
});

test("refuses to go over the contact limit", async () => {
  const w = world({ people: Array.from({ length: 1001 }, (_, i) => person(i + 1)) });
  const res = await w.call("send");
  assert.equal(res.code, 409);
  assert.match(res.data.error, /1001 contacts/);
  assert.equal(w.item.status, "draft");
  assert.equal(w.contacts.length, 0);
});

test("a refusal from the email service can be retried", async () => {
  const w = world({ refuse: true });
  const res = await w.call("send");
  assert.match(res.data.error, /domain not verified/);
  assert.equal(w.item.status, "preparing");
  assert.equal((await w.call("cancel")).code, 200);
  assert.equal(w.item.status, "draft");
});

test("typed text cannot add code to the email", () => {
  const html = emailHtml({ title: "<img src=x onerror=1>", body: "<script>x</script>", link: 'https://a.b/?q=">' });
  assert.doesNotMatch(html, /<script|<img/);
});

test("an unconfirmed send is never repeated by itself", async () => {
  const w = world({ item: { status: "sending" } });
  assert.match((await w.call("send")).data.error, /Check Broadcasts/);
  assert.equal(w.broadcasts.length, 0);
});
