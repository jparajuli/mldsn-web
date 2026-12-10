import { useEffect, useState } from "react";
import { MEMBERS_ON } from "../lib/supabase.js";
import { useAccount } from "../lib/useAccount.js";
import { emailHtml } from "../lib/email.js";
import { INTERESTS } from "../data/interests.js";
import { POSTS } from "../data/posts.js";
import { EVENTS } from "../data/siteData.js";

const SITE = "https://mldsnnepal.org";
const EMPTY = { title: "", body: "", link: "", interest: "", show_on_site: true, send_email: true };
const FIELDS = Object.keys(EMPTY);

export default function Compose() {
  const account = useAccount();
  let body;
  if (!MEMBERS_ON) body = <p className="lede">Member accounts are not switched on yet.</p>;
  else if (account.status === "loading") body = <p className="muted" role="status">Loading…</p>;
  else if (account.status !== "in") body = <p className="lede"><a href="/account">Sign in</a> as an organiser to see this page.</p>;
  // Hiding the page is a courtesy; the database and the server refuse everyone else.
  else if (account.role === "member") body = <p className="lede">Only organisers and admins can see this page.</p>;
  else body = <Desk supabase={account.supabase} />;
  return (
    <div className="wrap page">
      <h1>Send an announcement</h1>
      {body}
    </div>
  );
}

function Desk({ supabase }) {
  const [list, setList] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [id, setId] = useState(null);
  const [confirm, setConfirm] = useState(null); // counts shown before sending
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState(null);

  const reload = () => supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(100)
    .then(({ data, error }) => (error ? setNote({ bad: true, text: "Could not load announcements. Reload the page." }) : setList(data)));
  useEffect(() => { reload(); }, [supabase]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = patch => { setForm(f => ({ ...f, ...patch })); setConfirm(null); setNote(null); };
  const text = key => ({ value: form[key], onChange: e => change({ [key]: e.target.value }) });
  const tick = key => ({ checked: form[key], onChange: e => change({ [key]: e.target.checked }) });

  function startFrom(value) {
    const [kind, key] = value.split(":");
    if (kind === "post") {
      const p = POSTS.find(x => x.id === key);
      change({ title: p.title, body: p.excerpt, link: `${SITE}/blog/${p.id}` });
    } else if (kind === "event") {
      const ev = EVENTS.find(x => x.slug === key);
      change({ title: ev.title, body: `${ev.date}. ${ev.desc}`, link: `${SITE}/events/${ev.slug}` });
    }
  }

  async function call(action, announcement, extra) {
    const { data } = await supabase.auth.getSession();
    const res = await fetch("/api/announce", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
      body: JSON.stringify({ action, id: announcement, ...extra }),
    });
    const answer = await res.json().catch(() => null);
    if (!res.ok || !answer) throw new Error(answer?.error || "The server did not answer. Check the history below before trying again.");
    return answer;
  }

  // Everything that follows works on the saved copy, so save first.
  async function save() {
    const row = Object.fromEntries(FIELDS.map(k => [k, typeof form[k] === "string" ? form[k].trim() : form[k]]));
    if (!row.title || !row.body) throw new Error("Add a title and a message first.");
    if (row.link && !/^https:\/\/[^\s"<>]+$/i.test(row.link)) throw new Error("The link must start with https:// and have no spaces.");
    if (!row.show_on_site && !row.send_email) throw new Error("Choose to show it on the site, email it, or both.");
    const query = id
      ? supabase.from("announcements").update(row).eq("id", id)
      : supabase.from("announcements").insert(row);
    const { data, error } = await query.select("id").single();
    if (error) throw new Error("Not saved. Please try again.");
    setId(data.id);
    return data.id;
  }

  async function run(label, work) {
    setBusy(label);
    setNote(null);
    try { await work(); } catch (error) { setNote({ bad: true, text: error.message }); }
    setBusy("");
    reload();
  }

  const clear = () => { setForm(EMPTY); setId(null); setConfirm(null); };

  const saveDraft = () => run("Saving…", async () => { await save(); setNote({ text: "Draft saved." }); });
  const test = () => run("Sending test…", async () => {
    const { to } = await call("test", await save());
    setNote({ text: `Test sent to ${to}.` });
  });
  const check = () => run("Checking…", async () => {
    const saved = await save();
    setConfirm(form.send_email ? await call("check", saved) : { siteOnly: true });
  });

  async function deliver(announcement) {
    for (;;) {
      const answer = await call("send", announcement);
      if (answer.done) return answer.recipients;
      setBusy(`Preparing the list, ${answer.remaining} steps left. Keep this page open…`);
    }
  }
  const send = () => run("Sending…", async () => {
    if (confirm.siteOnly) {
      const { error } = await supabase.rpc("publish_announcement", { announcement: id });
      if (error) throw new Error("Not published. Please try again.");
      setNote({ text: "Published on the site." });
    } else {
      const n = await deliver(id);
      setNote({ text: n ? `Sent to ${n} ${n === 1 ? "person" : "people"}.` : "No one to email yet. Nothing was emailed." });
    }
    clear();
  });

  const edit = a => { setForm(Object.fromEntries(FIELDS.map(k => [k, a[k]]))); setId(a.id); setConfirm(null); setNote(null); window.scrollTo(0, 0); };
  const act = (label, work, done) => run(label, async () => { await work(); setNote({ text: done }); });
  const checked = async promise => { const { error } = await promise; if (error) throw new Error("That did not work. Reload and try again."); };

  const over = confirm && !confirm.siteOnly && confirm.contactsAfter > confirm.limit;
  const nearly = confirm && !confirm.siteOnly && !over && confirm.contactsAfter >= 0.9 * confirm.limit;

  return (
    <>
      <div className="form">
        <label>Start from
          <select value="" onChange={e => startFrom(e.target.value)}>
            <option value="">A blank message, or choose…</option>
            <optgroup label="Blog posts">{POSTS.map(p => <option key={p.id} value={`post:${p.id}`}>{p.title}</option>)}</optgroup>
            <optgroup label="Events">{EVENTS.map(ev => <option key={ev.slug} value={`event:${ev.slug}`}>{ev.title}</option>)}</optgroup>
          </select>
        </label>
        <label>Title (also the email subject)<input {...text("title")} maxLength="150" /></label>
        <label>Message<textarea {...text("body")} rows="8" maxLength="5000" /></label>
        <label>Link (optional)<input {...text("link")} type="url" maxLength="500" placeholder="https://" /></label>
        <label className="check"><input type="checkbox" {...tick("show_on_site")} /><span>Show on the Announcements page</span></label>
        <label className="check"><input type="checkbox" {...tick("send_email")} /><span>Email members who agreed to email</span></label>
        {form.send_email && (
          <label>Who gets the email
            <select {...text("interest")}>
              <option value="">Everyone who agreed</option>
              {INTERESTS.map(i => <option key={i} value={i}>Interested in {i}</option>)}
            </select>
          </label>
        )}
      </div>

      {form.send_email && (
        <details className="preview">
          <summary>Preview the email</summary>
          <iframe title="Email preview" sandbox="" srcDoc={emailHtml(form)} />
        </details>
      )}

      <p className="actions">
        <button className="button quiet" onClick={saveDraft} disabled={!!busy}>Save draft</button>
        {form.send_email && <button className="button quiet" onClick={test} disabled={!!busy}>Send a test to me</button>}
        <button className="button" onClick={check} disabled={!!busy}>{form.send_email ? "Review and send" : "Review and publish"}</button>
        {id && <button className="button quiet" onClick={clear} disabled={!!busy}>New message</button>}
      </p>

      {confirm && (
        <div className="confirm" role="group" aria-label="Confirm">
          {confirm.siteOnly ? <p>This will appear on the Announcements page. No email is sent.</p> : (
            <p>This will email <strong>{confirm.recipients}</strong> {confirm.recipients === 1 ? "person" : "people"}
              {form.show_on_site ? " and appear on the Announcements page" : ""}. It cannot be undone.</p>
          )}
          {nearly && <p className="error">{confirm.contactsAfter} of {confirm.limit} free contacts will be in use.</p>}
          {over && <p className="error">This needs {confirm.contactsAfter} contacts and the free plan allows {confirm.limit}. Choose a smaller group.</p>}
          <button className="button danger" onClick={send} disabled={!!busy || over}>{confirm.siteOnly ? "Confirm and publish" : "Confirm and send"}</button>
        </div>
      )}

      {busy && <p className="muted" role="status">{busy}</p>}
      {note && <p className={note.bad ? "error" : "notice"} role="status">{note.text}</p>}

      <section className="section">
        <h2>History</h2>
        {!list && <p className="muted">Loading…</p>}
        {list && !list.length && <p className="muted">Nothing yet.</p>}
        <ul className="member-list">
          {list?.map(a => (
            <li key={a.id}>
              <div>
                <strong>{a.title}</strong>
                <div className="muted">{describe(a)}</div>
              </div>
              <div className="role-pick">
                {a.status === "draft" && <>
                  <button className="button quiet" onClick={() => edit(a)} disabled={!!busy}>Edit</button>
                  <button className="button quiet" disabled={!!busy}
                    onClick={() => act("Deleting…", async () => { await checked(supabase.from("announcements").delete().eq("id", a.id)); if (a.id === id) clear(); }, "Draft deleted.")}>Delete</button>
                </>}
                {a.status === "preparing" && <>
                  <button className="button" disabled={!!busy} onClick={() => act("Sending…", () => deliver(a.id), "Sent.")}>Continue sending</button>
                  <button className="button quiet" disabled={!!busy} onClick={() => act("Cancelling…", () => call("cancel", a.id), "Cancelled. It is a draft again.")}>Cancel</button>
                </>}
                {a.status === "sending" && <>
                  <button className="button quiet" disabled={!!busy} onClick={() => act("Saving…", () => call("settle", a.id, { sent: true }), "Marked as sent.")}>It is in Resend</button>
                  <button className="button quiet" disabled={!!busy} onClick={() => act("Saving…", () => call("settle", a.id, { sent: false }), "It is a draft again.")}>It is not in Resend</button>
                </>}
                {a.published_at && <button className="button quiet" disabled={!!busy}
                  onClick={() => act("Removing…", () => checked(supabase.rpc("unpublish_announcement", { announcement: a.id })), "Removed from the site.")}>Take off the site</button>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function describe(a) {
  const day = d => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  if (a.status === "draft") return `Draft, ${day(a.created_at)}`;
  if (a.status === "preparing") return "Not sent yet: preparing the list";
  if (a.status === "sending") return "Send not confirmed. Check Broadcasts in Resend, then choose.";
  const email = a.send_email ? `emailed to ${a.recipients ?? "?"}` : "not emailed";
  return `Sent ${day(a.sent_at)}, ${email}${a.interest ? ` (${a.interest})` : ""}${a.published_at ? ", on the site" : ""}`;
}
