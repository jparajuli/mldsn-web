import { EVENTS } from "../data/siteData.js";
import { KIST_PHOTOS, LECTURE_PHOTOS } from "../data/gallery.js";
import { EventList } from "../components/Lists.jsx";
import OpenEvents from "../components/OpenEvents.jsx";

export default function Events() {
  const upcoming = EVENTS.filter(ev => ev.year === "Upcoming");
  const past = EVENTS.filter(ev => ev.year !== "Upcoming");
  const [talk, audience, laptops] = KIST_PHOTOS;

  return (
    <div className="wrap page">
      <h1>Events</h1>
      <p className="lede">Our national workshops, symposiums and webinars since 2018, many of them organised with MounTech Solution.</p>

      <OpenEvents />

      {upcoming.length > 0 && (
        <section className="section">
          <h2>Coming up</h2>
          <EventList events={upcoming} />
        </section>
      )}

      <section className="section">
        <h2>Past events</h2>
        <EventList events={past} />
      </section>

      <section className="section">
        <h2>In the room</h2>
        <div className="essay">
          {LECTURE_PHOTOS.map(p => (
            <figure key={p.src} className="wide">
              <img src={p.src} alt={p.alt} width="1200" height="556" loading="lazy" />
              <figcaption>{p.alt}</figcaption>
            </figure>
          ))}
          {[talk, audience].map(p => (
            <figure key={p.src}>
              <img src={p.src} alt={p.alt} width="960" height="720" loading="lazy" />
              <figcaption>{p.alt}, KIST College</figcaption>
            </figure>
          ))}
          <figure className="wide">
            <img src={laptops.src} alt={laptops.alt} width="960" height="720" loading="lazy" />
            <figcaption>{laptops.alt}, KIST College</figcaption>
          </figure>
        </div>
      </section>
    </div>
  );
}
