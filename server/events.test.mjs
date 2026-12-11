// The events server code against imitations of the database, the mail and the bot check.
import test from "node:test";
import assert from "node:assert/strict";
import { createHandler } from "./events.js";
import { addToProfile, sharePost, eventDates } from "../src/lib/linkedin.js";
import { calendarFile } from "../src/lib/calendar.js";
import { eventEmail } from "../src/lib/eventMail.js";
import { toBox, fromBox, nepalTime } from "../src/lib/eventTime.js";

const ID = "11111111-1111-1111-1111-111111111111";
const EVENT = "22222222-2222-2222-2222-222222222222";
const mail = (extra = {}) => ({
  id: 7, kind: "confirm_link", registration: ID, guest: true, name: "Test <b>", email: "t@example.com", mode: "online", status: "pending",
  slug: "agentic", title: "Agents, tools; and <script>", venue: "", sessions: [{ starts_at: "2027-01-09T12:15:00Z", minutes: 50 }], ...extra,
});

function world({ queue = [mail()], person = true, mailStatus = 200, refuse, env = {} } = {}) {
  const w = { calls: [], sent: [], done: [] };
  const reply = (data, status = 200) => ({ ok: status < 300, status, json: async () => data, text: async () => (data === null ? "" : JSON.stringify(data)) });
  w.fetch = async (url, { body, headers }) => {
    const data = JSON.parse(body);
    if (url.includes("turnstile")) return reply({ success: person });
    if (url.includes("resend")) { w.sent.push({ ...data, headers }); return reply({}, mailStatus); }
    const name = url.split("/rpc/")[1];
    w.calls.push(name);
    if (refuse?.[name]) return reply({ message: refuse[name] }, 400);
    if (name === "claim_mail") return reply(queue);
    if (name === "mail_done") { w.done.push(data.mail); return reply(null); }
    if (name === "guest_view") return reply({ status: "confirmed" });
    if (name === "issue_certificate") return reply("abc123");
    return reply(null);
  };
  const handler = createHandler({
    env: { VITE_SUPABASE_URL: "https://db.test", SUPABASE_SECRET_KEY: "sb_secret_x", RESEND_API_KEY: "re_x", TURNSTILE_SECRET_KEY: "t", ...env },
    fetch: w.fetch, gap: 0,
  });
  w.call = async (body, method = "POST") => {
    const res = { setHeader() {}, status(c) { this.code = c; return this; }, json(d) { this.body = d; } };
    await handler({ method, body, headers: {} }, res);
    return res;
  };
  return w;
}
const register = { action: "guest_register", event: EVENT, name: "Test", email: "t@example.com", mode: "online", check: "x" };

test("guest registration needs the bot check and both settings", async () => {
  let w = world({ person: false });
  assert.equal((await w.call(register)).code, 400);
  assert.deepEqual(w.calls, []);
  w = world({ env: { TURNSTILE_SECRET_KEY: "" } });
  assert.equal((await w.call(register)).code, 503);
  w = world();
  assert.deepEqual((await w.call(register)).body, { ok: true });
  assert.deepEqual(w.calls, ["guest_register", "claim_mail", "mail_done"]);
});

test("only a link signed by the server opens a registration", async () => {
  const w = world();
  await w.call(register);
  const link = /href="([^"]+)"/.exec(w.sent[0].html)[1];
  assert.match(link, /^https:\/\/mldsnnepal\.org\/events\/agentic#guest=/);
  const token = link.split("#guest=")[1];
  assert.equal((await w.call({ action: "guest", token, op: "confirm" })).code, 200);
  for (const bad of [ID, `${ID}.`, `${ID}.abc`, `${EVENT}.${token.split(".")[1]}`, "", null]) {
    assert.equal((await w.call({ action: "guest", token: bad, op: "cancel" })).code, 403, String(bad));
  }
  assert.ok(!w.calls.includes("guest_cancel"));
});

test("joining and certificates go through the signed link, without sending mail", async () => {
  const w = world();
  await w.call(register);
  const token = /#guest=([^"]+)"/.exec(w.sent[0].html)[1];
  w.calls.length = 0;
  await w.call({ action: "guest", token, op: "joined" });
  assert.equal((await w.call({ action: "guest", token, op: "certificate" })).body.certificate, "abc123");
  assert.deepEqual(w.calls, ["record_join", "guest_view", "guest_view", "issue_certificate"]);
});

test("emails escape what people typed and are marked sent only when accepted", async () => {
  let w = world({ queue: [mail({ kind: "confirmed", status: "confirmed" })] });
  await w.call({ action: "process" });
  assert.ok(!w.sent[0].html.includes("<script>") && !w.sent[0].html.includes("Test <b>"));
  assert.equal(w.sent[0].headers["Idempotency-Key"], "event-mail-7");
  assert.match(Buffer.from(w.sent[0].attachments[0].content, "base64").toString(), /DTSTART:20270109T121500Z\r\n/);
  assert.deepEqual(w.done, [7]);
  w = world({ mailStatus: 429, queue: [mail(), mail({ id: 8 })] });
  assert.deepEqual((await w.call({ action: "process" })).body, { sent: 0 });
  assert.equal(w.sent.length, 1);
  assert.deepEqual(w.done, []);
});

test("preview links stay on the preview, and database words reach the person only when meant to", async () => {
  const w = world({ env: { VERCEL_ENV: "preview", VERCEL_BRANCH_URL: "preview.example.app" } });
  await w.call({ action: "process" });
  assert.match(w.sent[0].html, /https:\/\/preview\.example\.app\/events\/agentic/);
  assert.equal((await world({ refuse: { guest_register: "Registration is closed" } }).call(register)).body.error, "Registration is closed.");
  assert.equal((await world({ refuse: { guest_register: "relation secret_table does not exist" } }).call(register)).body.error, "That did not work. Please try again.");
  assert.equal((await w.call({ action: "constructor" })).code, 400);
  assert.equal((await w.call({ action: "process" }, "GET")).code, 405);
});

test("calendar file and Nepal time", () => {
  const ics = calendarFile(mail(), "https://mldsnnepal.org/events/agentic");
  const slash = String.fromCharCode(92);
  assert.ok(ics.includes(`SUMMARY:Agents${slash}, tools${slash}; and <script>`));
  assert.ok(ics.split("\r\n").every(line => line.length <= 75));
  assert.equal(toBox("2027-01-09T12:15:00Z"), "2027-01-09T18:00");
  assert.equal(fromBox("2027-01-09T18:00"), "2027-01-09T12:15:00.000Z");
  assert.match(nepalTime("2027-01-09T12:15:00Z"), /^Sat 9 Jan 2027, 18:00 Nepal time$/);
  assert.match(eventEmail(mail({ kind: "cancelled" }), "x").subject, /^Cancelled/);
});

test("LinkedIn links carry the certificate's address and number", () => {
  const url = "https://mldsnnepal.org/certificate/0123456789abcdef";
  const add = new URL(addToProfile({ title: "Agents & tools", issued: "2027-01-09T14:00:00Z" }, url, "0123456789abcdef"));
  assert.equal(add.origin + add.pathname, "https://www.linkedin.com/profile/add");
  assert.deepEqual(["startTask", "issueYear", "issueMonth", "certUrl", "certId"].map(k => add.searchParams.get(k)),
    ["CERTIFICATION_NAME", "2027", "1", url, "MLDSN-0123456789"]);
  assert.equal(new URL(sharePost(url)).searchParams.get("url"), url);
  assert.equal(eventDates("2027-01-09T12:15:00Z", "2027-01-09T13:05:00Z"), "9 January 2027");
});
