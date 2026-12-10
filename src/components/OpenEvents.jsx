import { useEffect, useState } from "react";
import { WEB_EVENTS } from "../data/webEvents.js";
import { nepalTime } from "../lib/eventTime.js";

// Events made on the website that have not been cancelled and, not finished.
export default function OpenEvents() {
  const [now, setNow] = useState(0); // the clock is read in the browser, after the first paint
  useEffect(() => { setNow(Date.now()); }, []);
  const open = WEB_EVENTS.filter(ev => ev.status === "published" && ev.event_sessions.some(s => new Date(s.starts_at) > now - 86400000));
  if (!open.length) return null;
  return (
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
  );
}
