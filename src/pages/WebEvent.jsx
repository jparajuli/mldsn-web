import { useEffect, useState } from "react";
import { useAccount } from "../lib/useAccount.js";
import { MEMBERS_ON } from "../lib/supabase.js";
import SimpleText from "../lib/simpleText.jsx";
import Registration from "../components/Registration.jsx";
import { nepalTime, localTime, isNepal } from "../lib/eventTime.js";

const FORMATS = { webinar: "Webinar", workshop: "Hands-on workshop", hybrid: "Hybrid meet-up" };

// `initial` is the copy made when the site was built; the database copy replaces it once loaded.
export default function WebEvent({ slug, initial }) {
  const account = useAccount();
  const [event, setEvent] = useState(initial ?? null);
  const [missing, setMissing] = useState(false);
  const [here, setHere] = useState(false); // the visitor's own clock is known only in the browser

  useEffect(() => { setHere(true); }, []);
  useEffect(() => {
    if (!account.supabase) { if (account.status === "error" || !MEMBERS_ON) setMissing(true); return; }
    let live = true;
    account.supabase.from("events").select("*, event_sessions(starts_at, minutes)").eq("slug", slug).maybeSingle()
      .then(({ data, error }) => {
        if (!live) return;
        if (data) { setEvent(data); document.title = `${data.title} · MLDSN Nepal`; } else if (!error) { setEvent(null); setMissing(true); } else setMissing(true);
      });
    return () => { live = false; };
  }, [account.supabase, account.status, slug]);

  if (!event) {
    return (
      <div className="wrap page">
        <p><a href="/events">All events</a></p>
        {missing
          ? <><h1>Event not found</h1><p className="lede">This event does not exist or is not published yet.</p></>
          : <p className="muted" role="status">Loading…</p>}
      </div>
    );
  }

  const sessions = [...event.event_sessions].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return (
    <article className="wrap page">
      <p><a href="/events">All events</a></p>
      {event.status === "draft" && <p className="notice">Draft: only organisers can see this page. <a href="/admin/events">Edit or publish it</a>.</p>}
      {event.status === "cancelled" && <p className="error">This event has been cancelled.</p>}
      <h1>{event.title}</h1>
      <p className="lede">{event.summary}</p>

      <section className="event-facts">
        <p><strong>{FORMATS[event.format]}</strong>{event.venue ? ` · ${event.venue}` : " · Online"}</p>
        {sessions.length === 0 ? <p>Date to be announced.</p> : sessions.map(s => (
          <p key={s.starts_at}>
            {nepalTime(s.starts_at)} · {s.minutes} minutes
            {here && !isNepal() && <span className="muted"><br />Your time: {localTime(s.starts_at)}</span>}
          </p>
        ))}
      </section>

      <div className="prose"><SimpleText text={event.description} /></div>

      {event.speakers.length > 0 && (
        <section className="section">
          <h2>{event.speakers.length === 1 ? "Speaker" : "Speakers"}</h2>
          <ul className="speakers">
            {event.speakers.map((s, i) => <li key={i}><strong>{s.name}</strong>{s.role && <span className="muted"> · {s.role}</span>}</li>)}
          </ul>
        </section>
      )}

      <Registration event={{ ...event, sessions }} account={account} />
    </article>
  );
}
