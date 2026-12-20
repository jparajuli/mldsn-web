import { withProfile } from "../data/speakers.js";
import { nepalTime, localTime, isNepal, isOver } from "../lib/eventTime.js";

const FORMATS = { webinar: "Webinar", workshop: "Hands-on workshop", hybrid: "Hybrid meet-up" };

// A loop of connected points. Decoration only: drawn here, so it costs no extra download.
function Motif() {
  const points = [[160, 34], [268, 96], [246, 214], [118, 240], [48, 134]];
  return (
    <svg className="banner-art" viewBox="0 0 300 280" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M160 34 Q236 40 268 96 Q296 160 246 214 Q196 266 118 240 Q52 210 48 134 Q60 58 160 34 Z" />
        <path d="M160 34 L246 214 M268 96 L118 240 M48 134 L268 96" opacity=".35" />
      </g>
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 0 ? 17 : 11} fill={i === 0 ? "#F2B84B" : "currentColor"} />)}
    </svg>
  );
}

// Everything written here comes from the event, so editing the event updates the banner.
export default function EventBanner({ event, sessions, here }) {
  const open = event.status === "published" && sessions.length > 0 && !(here && isOver(sessions));
  const people = event.speakers.map(s => [s.name, s.role].filter(Boolean).join(", ")).join(" · ");
  return (
    <header className="event-banner">
      <Motif />
      <p className="banner-kind">{FORMATS[event.format]} · {event.venue || "Online"}</p>
      <h1>{event.title}</h1>
      <p className="banner-summary">{event.summary}</p>
      {sessions.length === 0 ? <p className="banner-when">Date to be announced</p> : sessions.map(s => (
        <p className="banner-when" key={s.starts_at}>
          {nepalTime(s.starts_at)} · {s.minutes} minutes
          {here && !isNepal() && <span><br />Your time: {localTime(s.starts_at)}</span>}
        </p>
      ))}
      {people && (
        <p className="banner-people">
          {event.speakers.map(withProfile).map((s, i) => s.photo && <img key={i} src={s.photo} alt="" width="48" height="48" />)}
          <span>With {people}</span>
        </p>
      )}
      {event.status !== "cancelled" && (
        <p className="banner-foot">
          {open && <a className="button on-pine" href="#register">Register</a>}
          <span>Certificate of attendance for registered participants who attend</span>
        </p>
      )}
    </header>
  );
}
