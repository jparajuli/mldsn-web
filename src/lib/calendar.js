// A calendar file (.ics) with one entry per session. Used by the event page and by the emails.
const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = s => String(s).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, c => `\\${c}`);
// Long lines must be folded.
const fold = line => line.match(/.{1,70}/gu).join("\r\n ");

export function calendarFile({ slug, title, venue, sessions }, url) {
  const entries = sessions.flatMap((s, i) => {
    const start = new Date(s.starts_at).getTime();
    return [
      "BEGIN:VEVENT",
      `UID:${slug}-${i}@mldsnnepal.org`,
      `DTSTAMP:${stamp(Date.now())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(start + s.minutes * 60000)}`,
      `SUMMARY:${esc(title)}`,
      `LOCATION:${esc(venue || "Online")}`,
      `DESCRIPTION:${esc(`Details and the join button: ${url}`)}`,
      "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MLDSN Nepal//Events//EN", ...entries, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
