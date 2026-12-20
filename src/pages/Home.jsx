import { EVENTS } from "../data/siteData.js";
import { WEB_EVENTS } from "../data/webEvents.js";
import { nepalTime } from "../lib/eventTime.js";
import { POSTS } from "../data/posts.js";
import { HERO_PHOTO, KIST_PHOTOS, LECTURE_PHOTOS } from "../data/gallery.js";
import { EventList, PostMeta } from "../components/Lists.jsx";
import { JoinBand } from "../components/Layout.jsx";
import { EMAIL } from "../links.js";

const ev_noDate = ev => ev.event_sessions.length === 0;

export default function Home() {
  const upcoming = WEB_EVENTS.filter(ev => ev.status === "published")
    .map(ev => ({ ev, at: ev.event_sessions.map(x => x.starts_at).sort().find(t => new Date(t) > Date.now()) }))
    .filter(x => x.at || ev_noDate(x.ev))
    .sort((a, b) => (a.at ? 0 : 1) - (b.at ? 0 : 1) || String(a.at).localeCompare(String(b.at)));
  const web = upcoming[0];
  const next = web ? { slug: web.ev.slug, title: web.ev.title, date: web.at ? nepalTime(web.at) : "Date to be announced" } : EVENTS.find(ev => ev.year === "Upcoming");
  const past = EVENTS.filter(ev => ev.year !== "Upcoming");
  const [discussion] = LECTURE_PHOTOS;
  const laptops = KIST_PHOTOS[2];

  return (
    <>
      <div className="wrap home-top">
        <div className="home-main">
          <h1>We learn machine learning and data science together, in Nepal.</h1>
          <p className="lede">A volunteer community of students, researchers and engineers since 2018, and the community partner of MounTech Solution.</p>
          <figure>
            <img src={HERO_PHOTO.src} alt={HERO_PHOTO.alt} width="960" height="720" />
            <figcaption>National Workshop at KIST College, Kathmandu</figcaption>
          </figure>
        </div>
        <aside className="noticeboard">
          {next && (
            <>
              <h2>Next up</h2>
              <p className="next-title"><a href={`/events/${next.slug}`}>{next.title}</a></p>
              <p className="muted">{next.date}</p>
              {next.date === "Date to be announced" && <p><a href="/account">Tell me when dates are out</a></p>}
              <hr />
            </>
          )}
          <h2>Want to speak?</h2>
          <p className="muted">Have an idea for a talk or a workshop? We would like to hear it.</p>
          <p><a href={`mailto:${EMAIL}`}>Write to {EMAIL}</a></p>
        </aside>
      </div>

      <div className="wrap">
        <section className="section prose">
          <h2>What is MLDSN Nepal?</h2>
          <p>MLDSN Nepal (Machine Learning and Data Science Network Nepal) is a non-profit community for learning machine learning and data science. This website announces our workshops and events, publishes articles and lets you join the community.</p>
          <p>A member account lets you keep your details, interests and email choices up to date. If you sign in with Google, we use your name and email address to create and open that account. Read our <a href="/privacy">privacy policy</a> and <a href="/terms">terms of service</a>.</p>
        </section>

        <section className="section">
          <h2>What we have run</h2>
          <EventList events={past.slice(0, 4)} />
          <p style={{ marginTop: 16 }}><a href="/events">All events since 2018</a></p>
        </section>

        <div className="photo-pair">
          <figure>
            <img src={discussion.src} alt={discussion.alt} width="1200" height="556" loading="lazy" />
            <figcaption>Questions during a session</figcaption>
          </figure>
          <figure>
            <img src={laptops.src} alt={laptops.alt} width="960" height="720" loading="lazy" />
            <figcaption>Hands-on work at KIST College</figcaption>
          </figure>
        </div>

        <section className="section">
          <h2>From the blog</h2>
          <div className="post-columns">
            {POSTS.slice(0, 3).map(post => (
              <article key={post.id}>
                <h3><a href={`/blog/${post.id}`}>{post.title}</a></h3>
                <PostMeta post={post} />
              </article>
            ))}
          </div>
          <p style={{ marginTop: 24 }}><a href="/blog">All posts</a></p>
        </section>
      </div>
      <JoinBand />
    </>
  );
}
