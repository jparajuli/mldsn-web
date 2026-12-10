// The words of each event email. Everything typed by people is escaped.
import { nepalTime } from "./eventTime.js";

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const WORDS = {
  confirm_link: m => m.status === "pending"
    ? [`Confirm your place: ${m.title}`, "Press the button to confirm. Your seat is held only after you do. If you did not ask for this, ignore this email.", "Confirm my place"]
    : [`Your link for ${m.title}`, "Here is your personal link to see or cancel your registration.", "Open my registration"],
  confirmed: m => [`You have a place: ${m.title}`, "Your registration is confirmed.", "Event page"],
  waiting: m => [`Waiting list: ${m.title}`, "All seats are taken. You are on the waiting list, and we will email you if a seat opens.", "Event page"],
  promoted: m => [`A seat opened for you: ${m.title}`, "You have moved from the waiting list. Your place is confirmed.", "Event page"],
  changed: m => [`New time: ${m.title}`, "The date or time has changed. The new times are below.", "Event page"],
  cancelled: m => [`Cancelled: ${m.title}`, "We are sorry, this event has been cancelled.", "Event page"],
  reminder: m => [`Coming up: ${m.title}`, "A reminder that the event is soon. The join button appears on the page 15 minutes before the start.", "Event page"],
};

export function eventEmail(m, link) {
  const [subject, line, button] = WORDS[m.kind](m);
  const times = m.kind === "cancelled" ? [] : m.sessions.map(s => `${nepalTime(s.starts_at)} (${s.minutes} minutes)`);
  const where = m.kind === "cancelled" ? "" : m.mode === "room" ? `In the room: ${m.venue}` : "Online";
  const why = "You get this because this address was used to register for an MLDSN Nepal event.";
  const personal = m.guest ? "This link is personal. Please do not forward it." : "";
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#fff;color:#222;font:16px/1.5 Arial,sans-serif">
<div style="max-width:560px;margin:0 auto">
<p style="margin:0 0 20px;color:#146349;font-weight:bold">MLDSN Nepal</p>
<h1 style="font-size:22px;margin:0 0 16px">${esc(m.title)}</h1>
<p>Hello ${esc(m.name)},</p>
<p>${esc(line)}</p>
${times.length ? `<p>${times.map(esc).join("<br>")}<br>${esc(where)}</p>` : ""}
<p style="margin:0 0 24px"><a href="${esc(link)}" style="display:inline-block;background:#146349;color:#fff;padding:10px 22px;border-radius:4px;text-decoration:none">${esc(button)}</a></p>
<p style="margin:32px 0 0;border-top:1px solid #ddd;padding-top:12px;font-size:13px;color:#555">${esc(why)} ${esc(personal)}</p>
</div></body></html>`;
  const text = [`Hello ${m.name},`, line, ...times, where, `${button}: ${link}`, why, personal].filter(Boolean).join("\n\n");
  return { subject, html, text };
}
