import { useEffect, useState } from "react";
import { useAccount } from "../lib/useAccount.js";
import { MEMBERS_ON } from "../lib/supabase.js";
import SimpleText from "../lib/simpleText.jsx";
import { withProfile } from "../data/speakers.js";
import Registration from "../components/Registration.jsx";
import EventBanner from "../components/EventBanner.jsx";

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
      <EventBanner event={event} sessions={sessions} here={here} />

      <div className="prose"><SimpleText text={event.description} /></div>

      {event.speakers.length > 0 && (
        <section className="section">
          <h2>{event.speakers.length === 1 ? "Speaker" : "Speakers"}</h2>
          <ul className="speakers">
            {event.speakers.map(withProfile).map((s, i) => (
              <li key={i}>
                {s.photo && <img src={s.photo} alt={s.name} width="120" height="120" loading="lazy" />}
                <div>
                  <h3>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a> : s.name}</h3>
                  {s.role && <p className="muted">{s.role}</p>}
                  {s.bio && <p>{s.bio}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {event.status !== "cancelled" && (
        <section className="section">
          <h2>Certificate</h2>
          <div className="prose">
            <p>Register, then attend using the Join now button on this page. After the event you can come back here to download your certificate of attendance as a PDF, add it to your LinkedIn profile or share it in a post.</p>
          </div>
        </section>
      )}

      <Registration event={{ ...event, sessions }} account={account} />
    </article>
  );
}
