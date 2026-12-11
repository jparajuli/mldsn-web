// Event times. Nepal is always UTC+5:45 (no daylight saving).
const NEPAL = 5.75 * 3600 * 1000;
const show = (date, timeZone) => new Intl.DateTimeFormat("en-GB", {
  weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone,
}).format(date);

// Written out by hand so the built page and the browser always agree.
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function nepalTime(iso) {
  const d = new Date(new Date(iso).getTime() + NEPAL);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${d.toISOString().slice(11, 16)} Nepal time`;
}
export const localTime = iso => show(new Date(iso), undefined);
export const isNepal = () => new Date().getTimezoneOffset() === -345;

// The organiser types Nepal time into a date-and-time box.
export const toBox = iso => new Date(new Date(iso).getTime() + NEPAL).toISOString().slice(0, 16);
export const fromBox = value => new Date(`${value}:00+05:45`).toISOString();

export const endOf = s => new Date(s.starts_at).getTime() + s.minutes * 60000;
export const isOver = (sessions, now = Date.now()) => sessions.length > 0 && sessions.every(s => endOf(s) <= now);
