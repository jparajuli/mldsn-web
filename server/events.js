// Guest registration and event emails. Runs only on the server: it holds the secret keys.
// Settings (Vercel environment variables), besides those the announcements use:
//   TURNSTILE_SECRET_KEY   secret; without it guest registration stays closed
import crypto from "node:crypto";
import { eventEmail } from "../src/lib/eventMail.js";
import { calendarFile } from "../src/lib/calendar.js";

class Stop extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// Messages from the database that are meant for the person registering.
const FRIENDLY = ["Registration is closed", "This event has no room seats", "Too many guest registrations today"];
const WITH_CALENDAR = ["confirmed", "promoted", "changed", "reminder"];

export function createHandler({ env = process.env, fetch = globalThis.fetch, wait = ms => new Promise(r => setTimeout(r, ms)), gap = 550 } = {}) {
  const base = env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_SECRET_KEY;
  const from = env.MAIL_FROM || "MLDSN Nepal <updates@mail.mldsnnepal.org>";
  const replyTo = env.MAIL_REPLY_TO || "aimldsn@gmail.com";
  // Where links in emails point. Never taken from the request.
  const site = env.VERCEL_ENV === "preview" && env.VERCEL_BRANCH_URL ? `https://${env.VERCEL_BRANCH_URL}` : "https://mldsnnepal.org";

  async function rpc(name, args) {
    const headers = { apikey: key, "Content-Type": "application/json" };
    if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
    const res = await fetch(`${base}/rest/v1/rpc/${name}`, { method: "POST", headers, body: JSON.stringify(args) });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) {
      const friendly = FRIENDLY.find(f => data?.message?.startsWith(f));
      if (friendly) throw new Stop(409, `${data.message}.`);
      if (data?.code === "23514") throw new Stop(400, "Please check your name and email address.");
      console.error("database refused:", name, res.status, data?.code);
      throw new Stop(502, "That did not work. Please try again.");
    }
    return data;
  }

  // A guest's personal link: the registration and a signature only this server can make.
  const sign = id => crypto.createHmac("sha256", key).update(`event-guest:${id}`).digest("base64url");
  function read(token) {
    const [id = "", mark = ""] = String(token).split(".");
    const right = Buffer.from(UUID.test(id) ? sign(id) : "-");
    const given = Buffer.from(mark);
    if (given.length !== right.length || !crypto.timingSafeEqual(given, right)) throw new Stop(403, "This link is not valid.");
    return id;
  }

  async function sendOne(m) {
    const page = `${site}/events/${m.slug}`;
    const stale = m.status === "cancelled" && m.kind !== "confirm_link" && m.kind !== "cancelled";
    if (!stale) {
      const { subject, html, text } = eventEmail(m, m.guest ? `${page}#guest=${m.registration}.${sign(m.registration)}` : page);
      const calendar = WITH_CALENDAR.includes(m.kind) && m.status === "confirmed" && m.sessions.length;
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `event-mail-${m.id}` },
        body: JSON.stringify({
          from, reply_to: replyTo, to: [m.email], subject, html, text,
          ...(calendar && { attachments: [{ filename: "event.ics", content: Buffer.from(calendarFile(m, page)).toString("base64") }] }),
        }),
      });
      if (!res.ok) {
        console.error("email refused:", res.status);
        return res.status !== 429; // over a limit: stop and try later
      }
    }
    await rpc("mail_done", { mail: m.id });
    return true;
  }

  // Sends what is waiting, up to 20 at a time. The database keeps the daily limit.
  async function process_() {
    if (!env.RESEND_API_KEY) return 0;
    const waiting = await rpc("claim_mail", { most: 20 });
    let sent = 0;
    for (const m of waiting) {
      if (sent) await wait(gap);
      if (!(await sendOne(m))) break;
      sent++;
    }
    return sent;
  }

  async function human(token) {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: String(token || "") }),
    });
    return (await res.json().catch(() => null))?.success === true;
  }

  const actions = {
    async process() {
      return { sent: await process_() };
    },
    async guest_register({ event, name, email, mode, question, check }) {
      if (!env.TURNSTILE_SECRET_KEY || !env.RESEND_API_KEY) throw new Stop(503, "Guest registration is not open yet.");
      if (!UUID.test(event) || !["online", "room"].includes(mode) || typeof name !== "string" || typeof email !== "string") throw new Stop(400, "Please check the form.");
      if (!(await human(check))) throw new Stop(400, "The check that you are a person did not pass. Please try again.");
      await rpc("guest_register", { event, guest_name: name, guest_email: email, how: mode, ask: String(question || "").slice(0, 500) });
      await process_().catch(() => {}); // the scheduled sender picks up anything left
      return { ok: true }; // the same answer whether or not the address is already registered
    },
    async guest({ token, op }) {
      const reg = read(token);
      if (op === "confirm") await rpc("guest_confirm", { reg });
      else if (op === "cancel") await rpc("guest_cancel", { reg });
      else if (op === "joined") await rpc("record_join", { reg });
      else if (op !== "view" && op !== "certificate") throw new Stop(400, "Not allowed.");
      if (op === "confirm") {
        // The confirmation, with its calendar file, goes the same way as everyone's.
        await rpc("queue_confirmation", { reg });
      }
      if (op === "confirm" || op === "cancel") await process_().catch(() => {});
      const view = await rpc("guest_view", { reg });
      if (!view) throw new Stop(404, "This registration no longer exists.");
      if (op === "certificate") return { ...view, certificate: await rpc("issue_certificate", { reg }) };
      return view;
    },
  };

  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.method !== "POST") throw new Stop(405, "Not allowed.");
      if (!base || !key) throw new Stop(503, "Events are not set up yet.");
      const body = (typeof req.body === "string" ? JSON.parse(req.body) : req.body) || {};
      const action = Object.hasOwn(actions, body.action) ? actions[body.action] : null;
      if (!action) throw new Stop(400, "Not allowed.");
      res.status(200).json(await action(body));
    } catch (error) {
      if (!(error instanceof Stop)) console.error("events failed:", error.message);
      res.status(error.status || 500).json({ error: error instanceof Stop ? error.message : "That did not work. Please try again." });
    }
  };
}
