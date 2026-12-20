import { useEffect, useState } from "react";
import { MEMBERS_ON } from "../lib/supabase.js";
import { useAccount, saveFile } from "../lib/useAccount.js";
import { toCsv } from "../lib/csv.js";
import { EVENTS } from "../data/siteData.js";
import { nepalTime, localTime, toBox, fromBox } from "../lib/eventTime.js";

const TEMPLATES = {
  webinar: { label: "Webinar", online_seats: 90, room_seats: 0, description: "What this webinar is about.\n\n## What we will cover\n\n1. First topic\n2. Second topic\n\n## Who it is for\n\nWrite who should come." },
  workshop: { label: "Hands-on workshop", online_seats: 40, room_seats: 0, description: "What you will build.\n\n## What we will do\n\n1. Set up\n2. Practise\n\n## What to bring\n\nA laptop." },
  hybrid: { label: "Hybrid meet-up", online_seats: 60, room_seats: 30, description: "What this meet-up is about.\n\n## Plan\n\n1. Talk\n2. Questions from the room and online" },
};
const TEAM = ["host", "moderator", "tech lead", "speaker", "helper"];
const slugify = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");
const plain = (error, fallback = "That did not work. Please try again.") => (error.code === "P0001" ? `${error.message}.` : fallback);

export default function EventDesk() {
  const account = useAccount();
  let body;
  if (!MEMBERS_ON) body = <p className="lede">Member accounts are not switched on yet.</p>;
  else if (account.status === "loading") body = <p className="muted" role="status">Loading…</p>;
  else if (account.status !== "in") body = <p className="lede"><a href="/account">Sign in</a> as an organiser to see this page.</p>;
  // Hiding the page is a courtesy; the database itself refuses everyone else.
  else if (account.role === "member") body = <p className="lede">Only organisers can see this page.</p>;
  else body = <Desk supabase={account.supabase} />;
  return <div className="wrap page"><h1>Run events</h1>{body}</div>;
}

function Desk({ supabase }) {
  const [events, setEvents] = useState(null);
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState(null);

  async function load() {
    const { data, error } = await supabase.from("events").select("*, event_sessions(id, starts_at, minutes)").order("created_at", { ascending: false });
    if (error) return setNote("Could not load events. Check that the events database step has been run.");
    setEvents(data);
  }
  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const title = form.get("title").trim();
    const slug = slugify(title);
    if (!slug || EVENTS.some(ev => ev.slug === slug) || events.some(ev => ev.slug === slug)) return setNote("Choose a different title (use some English letters or numbers).");
    const { label, ...template } = TEMPLATES[form.get("format")];
    const { data, error } = await supabase.from("events").insert({ slug, title, format: form.get("format"), ...template }).select("id").single();
    if (error) return setNote(plain(error));
    setNote(null);
    await load();
    setOpen(data.id);
  }

  if (!events) return <p className={note ? "error" : "muted"} role="status">{note || "Loading…"}</p>;
  const chosen = events.find(ev => ev.id === open);
  if (chosen) return <Edit key={chosen.id} supabase={supabase} event={chosen} reload={load} close={() => setOpen(null)} />;
  return (
    <>
      <ul className="member-list">
        {events.map(ev => (
          <li key={ev.id}>
            <div><strong>{ev.title}</strong><br /><span className="muted">{ev.status} · {ev.event_sessions.length ? nepalTime(ev.event_sessions[0].starts_at) : "no date yet"}</span></div>
            <p className="actions">
              <button className="button" onClick={() => setOpen(ev.id)}>Open</button>
              <a href={`/events/${ev.slug}`}>View page</a>
            </p>
          </li>
        ))}
      </ul>
      <section className="section">
        <h2>New event</h2>
        <form className="form" onSubmit={create}>
          <label>Title<input name="title" required maxLength="150" /></label>
          <label>Start from
            <select name="format">{Object.entries(TEMPLATES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}</select>
          </label>
          <button className="button" type="submit">Create draft</button>
        </form>
        {note && <p className="error" role="alert">{note}</p>}
      </section>
    </>
  );
}

function Edit({ supabase, event, reload, close }) {
  const [form, setForm] = useState({
    title: event.title, summary: event.summary, description: event.description, venue: event.venue,
    online_seats: event.online_seats, room_seats: event.room_seats,
    // Present once the certificate database step has been run.
    ...("signatory_name" in event && { signatory_name: event.signatory_name, signatory_title: event.signatory_title }),
    speakers: event.speakers.length ? event.speakers : [{ name: "", role: "", bio: "" }],
  });
  const [sessions, setSessions] = useState(() => event.event_sessions.length
    ? [...event.event_sessions].sort((a, b) => a.starts_at.localeCompare(b.starts_at)).map(s => ({ id: s.id, at: toBox(s.starts_at), minutes: s.minutes }))
    : [{ at: "", minutes: 50 }]);
  const [removed, setRemoved] = useState([]);
  const [link, setLink] = useState(null);
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(null);

  useEffect(() => {
    supabase.from("event_links").select("meeting_url").eq("event_id", event.id).maybeSingle().then(({ data }) => setLink(data?.meeting_url ?? ""));
  }, [event.id]);

  const field = key => ({ value: form[key], onChange: e => { setForm({ ...form, [key]: e.target.value }); setNote(null); } });
  const speaker = (i, key, value) => setForm({ ...form, speakers: form.speakers.map((s, j) => (j === i ? { ...s, [key]: value } : s)) });
  const session = (i, key, value) => setSessions(sessions.map((s, j) => (j === i ? { ...s, [key]: value } : s)));

  async function save(e) {
    e?.preventDefault();
    setBusy(true); setNote(null);
    try {
      const check = ({ error }) => { if (error) throw error; };
      check(await supabase.from("events").update({
        ...form, online_seats: Number(form.online_seats), room_seats: Number(form.room_seats),
        speakers: form.speakers.map(s => ({ name: s.name.trim(), role: s.role.trim(), bio: (s.bio ?? "").trim() })).filter(s => s.name),
      }).eq("id", event.id));
      for (const id of removed) check(await supabase.from("event_sessions").delete().eq("id", id));
      const next = [];
      for (const s of sessions) {
        if (!s.at) { next.push(s); continue; }
        const row = { event_id: event.id, starts_at: fromBox(s.at), minutes: Number(s.minutes) };
        const result = s.id ? await supabase.from("event_sessions").update(row).eq("id", s.id) : await supabase.from("event_sessions").insert(row).select("id").single();
        check(result);
        next.push({ ...s, id: s.id ?? result.data.id });
      }
      setSessions(next);
      setRemoved([]);
      if (link !== null) check(await supabase.from("event_links").upsert({ event_id: event.id, meeting_url: link.trim() }));
      await reload();
      setNote({ text: event.status === "published" ? "Saved. The public page updates in a few minutes." : "Saved." });
      return true;
    } catch (error) {
      setNote({ bad: true, text: plain(error, "Not saved. Check that the link starts with https://, sessions are 15 to 300 minutes (5 hours) and online seats are at most 95.") });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function status(next) {
    setAsking(null);
    // Publishing saves first, so what goes out is what is on screen.
    if (next === "published" && !(await save())) return;
    const { error } = await supabase.rpc("set_event_status", { event: event.id, new_status: next });
    if (error) return setNote({ bad: true, text: plain(error) });
    if (next === "cancelled") fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"action":"process"}' }).catch(() => {});
    await reload();
    setNote({ text: next === "published" ? "Published. Registration is open." : next === "cancelled" ? "Cancelled. Registered people are being emailed." : "Back to draft." });
  }

  async function remove() {
    const { error } = await supabase.from("events").delete().eq("id", event.id);
    if (error) return setNote({ bad: true, text: "Not deleted. Please try again." });
    await reload();
    close();
  }

  const confirm = (key, label, run, danger) => asking === key
    ? <><button type="button" className="button danger" onClick={run}>Yes, {label.toLowerCase()}</button><button type="button" className="button quiet" onClick={() => setAsking(null)}>No</button></>
    : <button type="button" className={`button ${danger ? "danger" : "quiet"}`} onClick={() => setAsking(key)}>{label}</button>;

  return (
    <>
      <p><button type="button" className="button quiet" onClick={close}>All events</button></p>
      <p className="lede">Status: <strong>{event.status}</strong>. <a href={`/events/${event.slug}`}>View page</a></p>

      <form className="form" onSubmit={save}>
        <label>Title<input {...field("title")} required maxLength="150" /></label>
        <label>Short summary<textarea {...field("summary")} rows="2" maxLength="600" /></label>
        <label>Description<textarea {...field("description")} rows="12" maxLength="20000" /></label>
        <p className="muted">Leave a blank line between paragraphs. Start a line with ## for a heading, 1. or - for a list, and use **two stars** for bold.</p>

        <fieldset>
          <legend>Speakers</legend>
          {form.speakers.map((s, i) => (
            <div className="speaker-fields" key={i}>
            <div className="fields">
              <label>Name<input value={s.name} onChange={e => speaker(i, "name", e.target.value)} maxLength="120" /></label>
              <label>Role or organisation<input value={s.role} onChange={e => speaker(i, "role", e.target.value)} maxLength="160" /></label>
            </div>
            <label>Short biography<textarea rows="3" maxLength="500" value={s.bio ?? ""} onChange={e => speaker(i, "bio", e.target.value)} /></label>
            </div>
          ))}
          <p><button type="button" className="button quiet" onClick={() => setForm({ ...form, speakers: [...form.speakers, { name: "", role: "", bio: "" }] })}>Add a speaker</button></p>
          <p className="muted">To remove a speaker, clear the name and save. People listed on our People page get their photo automatically; leave the biography empty to use the one there.</p>
        </fieldset>

        <fieldset>
          <legend>Date and time (Nepal time)</legend>
          {sessions.map((s, i) => (
            <div className="fields" key={s.id ?? `new-${i}`}>
              <label>Starts<input type="datetime-local" value={s.at} onChange={e => session(i, "at", e.target.value)} />
                {s.at && <span className="muted">Your time: {localTime(fromBox(s.at))}</span>}</label>
              <label>Minutes (15 to 300, that is up to 5 hours)<input type="number" min="15" max="300" required value={s.minutes} onChange={e => session(i, "minutes", e.target.value)} /></label>
              {sessions.length > 1 && <p><button type="button" className="button quiet" onClick={() => { if (s.id) setRemoved([...removed, s.id]); setSessions(sessions.filter((_, j) => j !== i)); }}>Remove this session</button></p>}
            </div>
          ))}
          <p><button type="button" className="button quiet" onClick={() => setSessions([...sessions, { at: "", minutes: 50 }])}>Add a session</button></p>
          <p className="muted">No date yet? Leave "Starts" empty. The page then says "Date to be announced" and registration opens once you add a date.</p>
        </fieldset>

        <fieldset>
          <legend>Seats and place</legend>
          <div className="fields">
            <label>Online seats (at most 95)<input type="number" min="0" max="95" required {...field("online_seats")} /></label>
            <label>Room seats (0 for online only)<input type="number" min="0" max="1000" required {...field("room_seats")} /></label>
            <label>Venue<input {...field("venue")} maxLength="200" /></label>
            <label>Meeting link (private)<input type="url" value={link ?? ""} disabled={link === null} onChange={e => setLink(e.target.value)} placeholder="https://meet.google.com/…" maxLength="300" /></label>
          </div>
          <p className="muted">Only registered people see the link, from 15 minutes before the start.</p>
        </fieldset>

        {"signatory_name" in event && (
          <fieldset>
            <legend>Certificate</legend>
            <div className="fields">
              <label>Signatory's name<input {...field("signatory_name")} maxLength="120" /></label>
              <label>Signatory's title<input {...field("signatory_title")} maxLength="160" /></label>
            </div>
            <p className="muted">Certificates can be downloaded only after the event ends and once a signatory is named. Check the spelling first: issued certificates do not change.</p>
          </fieldset>
        )}

        <p className="actions">
          <button className="button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
          {event.status !== "published" && confirm("publish", "Publish", () => status("published"))}
          {event.status === "published" && confirm("cancel", "Cancel the event", () => status("cancelled"), true)}
          {event.status !== "draft" && confirm("draft", "Return to draft", () => status("draft"))}
          {event.status === "draft" && confirm("delete", "Delete draft", remove, true)}
        </p>
        {note && <p className={note.bad ? "error" : "notice"} role="status">{note.text}</p>}
      </form>

      <Team supabase={supabase} event={event} />
      <People supabase={supabase} event={event} />
    </>
  );
}

function Team({ supabase, event }) {
  const [team, setTeam] = useState([]);
  const [error, setError] = useState(null);
  const load = () => supabase.rpc("team_list", { event: event.id }).then(({ data }) => setTeam(data ?? []));
  useEffect(() => { load(); }, [event.id]);

  async function change(name, args, form) {
    setError(null);
    const { error } = await supabase.rpc(name, args);
    if (error) return setError(plain(error));
    form?.reset();
    load();
  }

  return (
    <section className="section">
      <h2>Team on the day</h2>
      <p className="muted">Hosts and moderators can see registrations. Team members must have signed in once.</p>
      <ul className="member-list">
        {team.map(t => (
          <li key={t.user_id + t.role}>
            <div><strong>{t.name}</strong> <span className="muted">· {t.role}</span></div>
            <button className="button quiet" onClick={() => change("team_remove", { event: event.id, member: t.user_id, member_role: t.role })}>Remove</button>
          </li>
        ))}
      </ul>
      <form className="form" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); change("team_add", { event: event.id, member_email: f.get("email"), member_role: f.get("role") }, e.currentTarget); }}>
        <div className="fields">
          <label>Member's email<input type="email" name="email" required /></label>
          <label>Role<select name="role">{TEAM.map(r => <option key={r}>{r}</option>)}</select></label>
        </div>
        <button className="button quiet" type="submit">Add to team</button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </section>
  );
}

function People({ supabase, event }) {
  const [people, setPeople] = useState(null);
  const [mail, setMail] = useState(null);
  const [note, setNote] = useState(null);
  const [attended, setAttended] = useState(null); // null until the certificate step has been run

  async function attendance(ids) {
    const { data, error } = await supabase.from("attendance").select("registration_id").in("registration_id", ids);
    setAttended(error ? null : new Set(data.map(a => a.registration_id)));
  }

  async function mark(id, present) {
    setNote(null);
    const { error } = await supabase.rpc("set_attended", { reg: id, present });
    if (error) setNote(plain(error));
    attendance(people.map(p => p.id));
  }

  async function load() {
    const day = new Date(Date.now() - 86400000).toISOString();
    const [regs, sent, waiting] = await Promise.all([
      supabase.from("registrations").select("id, name, email, mode, status, question, user_id").eq("event_id", event.id).order("queued_at"),
      supabase.from("event_mail").select("id", { count: "exact", head: true }).gt("sent_at", day),
      supabase.from("event_mail").select("id", { count: "exact", head: true }).is("sent_at", null).lt("attempts", 3),
    ]);
    setPeople(regs.data ?? []);
    attendance((regs.data ?? []).map(r => r.id));
    setMail({ sent: sent.count ?? 0, waiting: waiting.count ?? 0 });
  }
  useEffect(() => { load(); }, [event.id, event.status]);

  async function send() {
    setNote(null);
    const res = await fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"action":"process"}' }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setNote(res?.ok ? `Sent ${data.sent}.` : data?.error || "Not sent. Please try again.");
    load();
  }

  if (!people) return null;
  const count = (status, mode) => people.filter(p => p.status === status && (!mode || p.mode === mode)).length;
  const confirmed = count("confirmed");
  return (
    <section className="section">
      <h2>Registrations</h2>
      <p>{count("confirmed", "online")} online and {count("confirmed", "room")} in the room confirmed. {count("waiting")} waiting. {count("pending")} guests not yet confirmed.</p>
      <p>Event emails (all events): {mail.sent} of 90 sent in the last 24 hours, {mail.waiting} waiting.</p>
      {confirmed > 150 && <p className="error">Reminders go out in the 48 hours before the start, about 180 at most. With {confirmed} places, some people may not get one.</p>}
      {mail.sent + mail.waiting > 90 && <p className="error">More emails are waiting than today's free limit allows. The rest go out over the next day.</p>}
      <p className="actions">
        <button className="button quiet" onClick={send} disabled={!mail.waiting}>Send waiting emails now</button>
        <button className="button quiet" disabled={!people.length} onClick={() => saveFile(`${event.slug}-registrations.csv`, "text/csv",
          toCsv([["Name", "Email", "How", "Status", "Question", "Account"], ...people.map(p => [p.name, p.email, p.mode, p.status, p.question, p.user_id ? "member" : "guest"])]))}>Download list</button>
      </p>
      {note && <p className="notice" role="status">{note}</p>}
      <ul className="member-list">
        {people.map(p => (
          <li key={p.id}>
            <div><strong>{p.name}</strong> <span className="muted">{p.email}</span>{p.question && <><br />“{p.question}”</>}</div>
            <span className="muted">{p.mode} · {p.status}</span>
            {attended && p.status === "confirmed" && (
              <label className="writer"><input type="checkbox" checked={attended.has(p.id)} onChange={e => mark(p.id, e.target.checked)} /> Attended</label>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
