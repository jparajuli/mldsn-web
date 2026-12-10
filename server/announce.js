// Sends announcements. Runs only on the server: it holds the secret keys.
// Settings (Vercel environment variables):
//   VITE_SUPABASE_URL     the project address (public)
//   SUPABASE_SECRET_KEY   secret
//   RESEND_API_KEY        secret
//   MAIL_FROM, MAIL_REPLY_TO   optional
import { emailHtml, emailText } from "../src/lib/email.js";
import { plan } from "./plan.js";

export const CONTACT_LIMIT = 1000; // Resend's free plan for announcements
const SEGMENT_NAME = "MLDSN send";
const UNSUBSCRIBE = "{{{RESEND_UNSUBSCRIBE_URL}}}";

class Stop extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function createHandler({ env = process.env, fetch = globalThis.fetch, wait = ms => new Promise(r => setTimeout(r, ms)), budget = 40000, gap = 550 } = {}) {
  const base = env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_SECRET_KEY;
  const from = env.MAIL_FROM || "MLDSN Nepal <updates@mail.mldsnnepal.org>";
  const replyTo = env.MAIL_REPLY_TO || "aimldsn@gmail.com";

  // Database, with the secret key.
  async function db(path, { method = "GET", body, prefer } = {}) {
    const headers = { apikey: key, "Content-Type": "application/json" };
    if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`; // older style of key
    if (prefer) headers.Prefer = prefer;
    const res = await fetch(`${base}/rest/v1/${path}`, { method, headers, body: body && JSON.stringify(body) });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) {
      if (data?.code === "23505" && /one_send_at_a_time/.test(data.message)) throw new Stop(409, "Another announcement is being sent. Finish or cancel it first.");
      // Table and rule names only; no member details.
      console.error("database refused:", method, path.split("?")[0], res.status, data?.code, data?.message);
      throw new Stop(502, "The database did not accept the request.");
    }
    return data;
  }
  // The database returns at most 1,000 rows at a time.
  async function rows(path, options) {
    const all = [];
    for (let offset = 0; ; offset += 1000) {
      const page = await db(`${path}${path.includes("?") ? "&" : "?"}limit=1000&offset=${offset}`, options);
      all.push(...page);
      if (page.length < 1000) return all;
    }
  }

  // Mailing service. Calls are spaced out to stay under its rate limit.
  let last = 0;
  async function mail(method, path, body) {
    for (let attempt = 0; ; attempt++) {
      const pause = last + gap - Date.now();
      if (pause > 0) await wait(pause);
      last = Date.now();
      const res = await fetch(`https://api.resend.com${path}`, {
        method,
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
      if (res.status === 429 && attempt < 3) { await wait(1000 * (attempt + 1)); continue; }
      const data = await res.json().catch(() => null);
      if (method === "DELETE" && res.status === 404) return null;
      if (!res.ok) {
        const error = new Stop(502, `The email service refused the request${data?.message ? `: ${data.message}` : "."}`);
        error.refused = res.status < 500;
        throw error;
      }
      return data;
    }
  }
  async function list(path) {
    const all = [];
    for (let after = ""; ; ) {
      const page = await mail("GET", `${path}?limit=100${after}`);
      all.push(...page.data);
      if (!page.has_more || !page.data.length) return all;
      after = `&after=${encodeURIComponent(page.data.at(-1).id)}`;
    }
  }

  async function staff(req) {
    const token = /^Bearer (.+)$/.exec(req.headers.authorization || "")?.[1];
    if (!token) throw new Stop(401, "Sign in first.");
    const res = await fetch(`${base}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Stop(401, "Your sign-in has expired. Reload the page.");
    const user = await res.json();
    const [role] = await db(`member_roles?select=role&user_id=eq.${encodeURIComponent(user.id)}`);
    if (!["organiser", "admin"].includes(role?.role)) throw new Stop(403, "Only organisers can send announcements.");
    return user;
  }

  async function audience(item) {
    const everyone = await rows("rpc/mail_recipients", { method: "POST", body: {} });
    const recipients = item.interest ? everyone.filter(p => p.interests.includes(item.interest)) : everyone;
    return { everyone, recipients };
  }

  const update = (id, status, changes) =>
    db(`announcements?id=eq.${id}&status=eq.${status}`, { method: "PATCH", body: changes, prefer: "return=representation" });

  async function segmentId() {
    const found = (await list("/segments")).find(s => s.name === SEGMENT_NAME);
    return found ? found.id : (await mail("POST", "/segments", { name: SEGMENT_NAME })).id;
  }

  async function remember(email, person) {
    await db("mail_contacts?on_conflict=email", {
      method: "POST", prefer: "resolution=merge-duplicates",
      body: { email, user_id: person.user_id, consent_id: person.consent_id },
    });
  }

  async function apply(op, segment) {
    const path = `/contacts/${encodeURIComponent(op.email)}`;
    const forgetRecord = () => db(`mail_contacts?email=eq.${encodeURIComponent(op.email)}`, { method: "DELETE" });
    if (op.do === "forget") {
      if (op.exists) await mail("DELETE", path);
      await forgetRecord();
    } else if (op.do === "unsubscribed") {
      await db("rpc/record_unsubscribe", { method: "POST", body: { member: op.person.user_id } });
      await mail("DELETE", path);
      await forgetRecord();
    } else if (op.do === "resubscribe") {
      await mail("PATCH", path, { unsubscribed: false });
      await remember(op.email, op.person);
    } else if (op.do === "create") {
      await mail("POST", "/contacts", {
        email: op.email, first_name: op.person.full_name.split(/\s+/)[0] || "", unsubscribed: false, segments: [{ id: segment }],
      });
      await remember(op.email, op.person);
    } else if (op.do === "add") {
      await mail("POST", `${path}/segments/${segment}`);
      await remember(op.email, op.person);
    } else if (op.do === "note") {
      await remember(op.email, op.person);
    } else if (op.do === "drop") {
      await mail("DELETE", `${path}/segments/${segment}`);
    }
  }

  async function prepare(item) {
    const segment = await segmentId();
    const state = {
      ...(await audience(item)),
      records: await rows("mail_contacts?select=email,user_id,consent_id&order=email"),
      contacts: await list("/contacts"),
      segment: (await list(`/segments/${segment}/contacts`)).map(c => c.email),
    };
    return { segment, ...plan(state) };
  }

  async function send(item, user) {
    if (!item.send_email) throw new Stop(400, "This announcement is not set to be emailed.");
    if (item.status === "draft") {
      if (!(await update(item.id, "draft", { status: "preparing" })).length) throw new Stop(409, "This announcement is already being sent.");
    } else if (item.status !== "preparing") throw new Stop(409, item.status === "sent"
      ? "This announcement has already been sent."
      : "Sending was started but not confirmed. Check Broadcasts in Resend before doing anything else.");

    const started = Date.now();
    const { segment, ops, count, contactsAfter } = await prepare(item);
    if (contactsAfter > CONTACT_LIMIT) {
      await update(item.id, "preparing", { status: "draft" });
      throw new Stop(409, `This would need ${contactsAfter} contacts; the free plan allows ${CONTACT_LIMIT}. Nothing was sent.`);
    }
    // Work in short turns; the page asks again until the list is ready.
    for (let i = 0; i < ops.length; i++) {
      if (i > 0 && Date.now() - started > budget) return { done: false, remaining: ops.length - i };
      await apply(ops[i], segment);
    }

    const now = new Date().toISOString();
    const published_at = item.show_on_site ? now : null;
    if (!(await update(item.id, "preparing", { status: "sending" })).length) throw new Stop(409, "This announcement is already being sent.");
    let broadcast = null;
    if (count > 0) {
      try {
        broadcast = await mail("POST", "/broadcasts", {
          segment_id: segment, from, reply_to: replyTo, subject: item.title, name: item.title,
          html: emailHtml(item, UNSUBSCRIBE), text: emailText(item, UNSUBSCRIBE), send: true,
        });
      } catch (error) {
        // A clear "no" means nothing went out, so it is safe to try again.
        if (error.refused) { await update(item.id, "sending", { status: "preparing" }); throw error; }
        throw new Stop(502, "We could not confirm the send. Check Broadcasts in Resend before doing anything else.");
      }
    }
    await update(item.id, "sending", { status: "sent", sent_at: now, published_at, recipients: count, broadcast_id: broadcast?.id ?? null });
    await db("activity_log", { method: "POST", body: { actor: user.id, action: "announcement sent", details: { announcement: item.id, recipients: count } } });
    return { done: true, recipients: count };
  }

  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.method !== "POST") throw new Stop(405, "Not allowed.");
      if (!base || !key || !env.RESEND_API_KEY) throw new Stop(503, "Email is not set up yet.");
      const user = await staff(req);
      const { action, id } = req.body || {};
      if (!/^[0-9a-f-]{36}$/i.test(id || "")) throw new Stop(400, "Unknown announcement.");
      const [item] = await db(`announcements?select=*&id=eq.${id}`);
      if (!item) throw new Stop(404, "That announcement no longer exists.");

      if (action === "check") {
        const { ops: _ops, segment: _segment, ...counts } = await prepare(item);
        return res.status(200).json({ recipients: counts.count, contactsAfter: counts.contactsAfter, limit: CONTACT_LIMIT });
      }
      if (action === "test") {
        // A test only ever goes to the person asking.
        await mail("POST", "/emails", { from, to: [user.email], reply_to: replyTo, subject: `[Test] ${item.title}`, html: emailHtml(item), text: emailText(item) });
        return res.status(200).json({ to: user.email });
      }
      if (action === "send") return res.status(200).json(await send(item, user));
      if (action === "cancel") {
        if (!(await update(item.id, "preparing", { status: "draft" })).length) throw new Stop(409, "There is nothing to cancel.");
        return res.status(200).json({ cancelled: true });
      }
      // If a send could not be confirmed, the organiser checks Resend and says what happened.
      if (action === "settle") {
        const sent = req.body.sent === true;
        const now = new Date().toISOString();
        const changes = sent
          ? { status: "sent", sent_at: now, published_at: item.show_on_site ? now : null }
          : { status: "draft" };
        if (!(await update(item.id, "sending", changes)).length) throw new Stop(409, "There is nothing to settle.");
        return res.status(200).json({ settled: true });
      }
      throw new Stop(400, "Unknown action.");
    } catch (error) {
      if (!(error instanceof Stop)) console.error("announce failed:", error.name);
      return res.status(error.status || 500).json({ error: error instanceof Stop ? error.message : "Something went wrong. Please try again." });
    }
  };
}
