import { EMAIL } from "../links.js";
import { GALLERY } from "../data/gallery.js";
import PastEventSections from "../components/PastEventSections.jsx";
import { PAST_EVENTS } from "../data/pastEvents/index.js";
import POSTER_2021 from "../assets/events/nwmlds2021-poster.jpg";
import POSTER_2020 from "../assets/events/nwmlds2020-poster.jpg";
import POSTER_2019 from "../assets/events/nwmlds2019-poster.jpg";

// Posters and talk photos belonging to an event, by slug.
const EXTRAS = {
  "national-workshop-2021": {
    poster: {
      src: POSTER_2021, width: 1400, height: 788,
      alt: "Poster for the 4th National Workshop on Machine Learning and Data Science, 15–19 September 2021, online. Keynote speakers: Prof. Dr. Danda B. Rawat, Prof. Dr. Manish Pokharel, Dr. Sameer Maskey and Prof. Dr. Shashidhar Ram Joshi.",
    },
    talks: GALLERY,
  },
  "national-workshop-2020": {
    poster: {
      src: POSTER_2020, width: 1080, height: 607,
      alt: "Poster for the 3rd National Workshop on Machine Learning and Data Science, 30 July to 3 August 2020, online. It lists the keynote speakers Dr. Sameer Maskey, Prof. Dr. Shashidhar Ram Joshi and Dr. Sunil Aryal, moderator Surya Basnet, the speakers, the organisers MounTech Solution and MLDSN, sponsors and partners, and the thematic areas.",
    },
  },
  "national-workshop-2019": {
    poster: {
      src: POSTER_2019, width: 1600, height: 800,
      alt: "Poster for the 2nd National Workshop on Machine Learning and Data Science, 10–14 July 2019, KIST College, Kathmandu, showing instructors, guest speakers and topics.",
    },
  },
};

export default function EventPage({ event }) {
  const { poster, talks = [] } = EXTRAS[event.slug] || {};
  const data = PAST_EVENTS[event.slug];
  const photos = talks.filter(t => t.src);
  const others = talks.filter(t => !t.src);

  return (
    <article className="wrap page">
      <p><a href="/events">All events</a></p>
      <h1>{event.title}</h1>
      <p className="lede">{[event.date, event.location, event.type].filter(Boolean).join(" · ")}</p>
      {!data && (
        <div className="prose">
          <p>{event.desc}</p>
          {event.url && <p><a href={event.url} target="_blank" rel="noreferrer">Full programme and details</a></p>}
          {event.year === "Upcoming" && <p><a href="/account">Join to hear when dates are out</a></p>}
        </div>
      )}

      {poster && (
        <figure className="poster" style={{ marginTop: 32 }}>
          <img src={poster.src} alt={poster.alt} width={poster.width} height={poster.height} />
        </figure>
      )}

      {data && <PastEventSections data={data} />}

      {photos.length > 0 && (
        <section className="section">
          <h2>From the talks</h2>
          <div className="essay">
            {photos.map((t, i) => (
              <figure key={t.name} className={i % 5 === 0 ? "wide" : undefined}>
                <img src={t.src} alt={t.name} width="960" height="540" loading="lazy" />
                <figcaption><strong>{t.name}</strong>. {t.note}</figcaption>
              </figure>
            ))}
          </div>
          {others.map(t => <p key={t.name} style={{ marginTop: 20 }}>Also speaking: {t.name}, {t.note.toLowerCase()}.</p>)}
        </section>
      )}
      {data && (
        <section className="section">
          <p className="muted">
            Would you like your name, photo or biography changed or removed from this page? <a href={`mailto:${EMAIL}?subject=Change%20to%20a%20past%20event%20page`}>Email us</a> and tell us which page and what to change. More in our <a href="/privacy#past-events">privacy page</a>.
          </p>
        </section>
      )}
    </article>
  );
}
