import { useEffect, useState } from "react";
import { WEB_EVENTS } from "../data/webEvents.js";
import { nepalTime } from "../lib/eventTime.js";

// Events made on the website that have not been cancelled and, not finished.
export default function OpenEvents() {
  const [now, setNow] = useState(0); // the clock is read in the browser, after the first paint
  useEffect(() => { setNow(Date.now()); }, []);
  const open = WEB_EVENTS.filter(ev => ev.status === "published" && ev.event_sessions.some(s => new Date(s.starts_at) > now - 86400000));
  const soon = WEB_EVENTS.filter(ev => ev.status === "published" && ev.event_sessions.length === 0);
  if (!open.length && !soon.length) return null;
  return (
    <>
      {open.length > 0 && (
    <section className="section">
      <h2>Open for registration</h2>
      <ul className="event-list">
        {open.map(ev => (
          <li key={ev.slug}>
            <span className="date">{nepalTime(ev.event_sessions.map(s => s.starts_at).sort()[0])}</span>
            <a href={`/events/${ev.slug}`}>{ev.title}</a>
            <span className="place">{ev.venue || "Online"}</span>
          </li>
        ))}
      </ul>
    </section>
      )}
      {soon.length > 0 && (
        <section className="section">
          <h2>Coming up</h2>
          <ul className="event-list">
            {soon.map(ev => (
              <li key={ev.slug}>
                <span className="date">Date to be announced</span>
                <a href={`/events/${ev.slug}`}>{ev.title}</a>
                <span className="place">{ev.venue || "Online"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
