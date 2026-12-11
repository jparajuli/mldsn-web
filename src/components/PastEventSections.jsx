import { pastImage } from "../data/pastEvents/images.js";

function Portrait({ photo }) {
  const src = photo && pastImage(photo.file);
  return src ? <img className="portrait" src={src} alt="" width={photo.w} height={photo.h} loading="lazy" /> : null;
}

function PeopleList({ people, linkIds }) {
  return (
    <ul className="people">
      {people.map(p => (
        <li key={p.id} id={linkIds ? `speaker-${p.id}` : undefined}>
          <Portrait photo={p.photo} />
          <div>
            <h3>{p.name}</h3>
            {p.moderator && <p className="muted">Moderator</p>}
            {p.role && <p className="muted">{p.role}</p>}
            {p.talk && (
              <>
                <p className="talk"><strong>Talk:</strong> {p.talk.title}</p>
                {p.talk.summary && (
                  <details className="bio">
                    <summary>About the talk</summary>
                    <p>{p.talk.summary}</p>
                  </details>
                )}
              </>
            )}
            {p.bio && (
              <details className="bio">
                <summary>Biography</summary>
                <p>{p.bio}</p>
              </details>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Logos({ title, logos }) {
  if (!logos?.length) return null;
  return (
    <>
      <h3>{title}</h3>
      <ul className="logos">
        {logos.map(l => (
          <li key={l.file}>
            <img src={pastImage(l.file)} alt={l.name} width={l.w} height={l.h} loading="lazy" />
          </li>
        ))}
      </ul>
    </>
  );
}

// The sections of a past event page, in reading order. A section with no content is left out.
export default function PastEventSections({ data }) {
  const speakerIds = new Set([...(data.keynotes || []), ...(data.guests || [])].map(p => p.id));
  const jump = [
    data.schedule?.length && ["programme", "Programme"],
    (data.keynotes?.length || data.guests?.length) && ["speakers", "Speakers"],
    data.panels?.length && ["panels", "Panels"],
    data.mentors?.length && ["mentors", "Mentors"],
    data.agenda?.length && ["agenda", "Agenda"],
    data.webinars?.length && ["webinars", data.webinarsTitle || "Webinars"],
    data.photos?.length && ["photos", "Photos"],
    data.committee?.length && ["committee", "Committee"],
    data.logos?.length && ["partners", "Partners"],
  ].filter(Boolean);

  return (
    <>
      {data.facts?.length > 0 && (
        <section className="section">
          <ul className="entries">
            {data.facts.map(([k, v]) => <li key={k}><span className="key">{k}</span><span>{v}</span></li>)}
          </ul>
          {jump.length > 0 && (
            <p className="jump">
              On this page: {jump.map(([id, label], i) => <span key={id}>{i > 0 && " · "}<a href={`#${id}`}>{label}</a></span>)}
            </p>
          )}
        </section>
      )}

      <section className="section">
        <h2>{data.aboutTitle || "About the workshop"}</h2>
        {data.aboutNote && <p className="muted" style={{ marginBottom: 14 }}>{data.aboutNote}</p>}
        <div className="prose">
          {data.about.map((t, i) => <p key={i}>{t}</p>)}
          {data.participation?.length > 0 && <ul>{data.participation.map(t => <li key={t}>{t}</li>)}</ul>}
        </div>
        <div className="twocol">
          {data.audience?.length > 0 && (
            <div>
              <h3>Who it was for</h3>
              <ul className="plain">{data.audience.map(t => <li key={t}>{t}</li>)}</ul>
            </div>
          )}
          {data.topics?.length > 0 && (
            <div>
              <h3>Topics covered</h3>
              <ul className="plain">{data.topics.map(t => <li key={t}>{t}</li>)}</ul>
            </div>
          )}
          {data.highlights?.length > 0 && (
            <div>
              <h3>Highlights</h3>
              <ul className="plain">{data.highlights.map(t => <li key={t}>{t}</li>)}</ul>
            </div>
          )}
        </div>
      </section>

      {data.schedule?.length > 0 && (
        <section className="section" id="programme">
          <h2>Programme</h2>
          <p className="muted">All times are Nepal Time. Titles and speakers are as listed in the programme.</p>
          {data.schedule.map((day, i) => (
            <details key={day.label} className="day" open={i === 0}>
              <summary>{day.label}</summary>
              <ol className="sessions">
                {day.sessions.map(s => (
                  <li key={`${s.kind}-${s.number}`}>
                    <span className="time">{s.time}</span>
                    <div>
                      <p><strong>{s.kind} {s.number}: {s.title}</strong></p>
                      <p>
                        {s.speakerId && speakerIds.has(s.speakerId) ? <a href={`#speaker-${s.speakerId}`}>{s.speaker}</a> : s.speaker}
                        {s.speakerRole && <span className="muted">, {s.speakerRole}</span>}
                      </p>
                      {s.abstract && (
                        <details className="bio">
                          <summary>Abstract</summary>
                          <p>{s.abstract}</p>
                        </details>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </section>
      )}

      {(data.keynotes?.length > 0 || data.guests?.length > 0) && (
        <section className="section" id="speakers">
          <h2>Speakers</h2>
          <p className="muted">Titles are as published for the event.</p>
          {data.keynotes?.length > 0 && <><h3>{data.keynotesTitle || "Keynote speakers"}</h3><PeopleList people={data.keynotes} linkIds /></>}
          {data.guests?.length > 0 && <><h3 style={{ marginTop: 32 }}>{data.guestsTitle || "Guest speakers"}</h3><PeopleList people={data.guests} linkIds /></>}
        </section>
      )}

      {data.agenda?.length > 0 && (
        <section className="section" id="agenda">
          <h2>Agenda</h2>
          {data.agenda.map(g => (
            <div key={g.heading} style={{ marginBottom: 16 }}>
              <h3>{g.heading}</h3>
              <ul className="plain">{g.items.map(t => <li key={t}>{t}</li>)}</ul>
            </div>
          ))}
        </section>
      )}

      {data.panels?.length > 0 && (
        <section className="section" id="panels">
          <h2>Panel sessions</h2>
          {data.panels.map(pn => (
            <div key={pn.label} style={{ marginBottom: 24 }}>
              <h3>{pn.title ? `${pn.label}: ${pn.title}` : pn.label}</h3>
              <PeopleList people={pn.people} />
            </div>
          ))}
        </section>
      )}

      {data.mentors?.length > 0 && (
        <section className="section" id="mentors">
          <h2>Project mentors</h2>
          <PeopleList people={data.mentors} />
        </section>
      )}

      {data.webinars?.length > 0 && (
        <section className="section" id="webinars">
          <h2>{data.webinarsTitle || "Webinars"}</h2>
          <p className="muted">{data.webinarsNote || "Times are Nepal Time. Titles are as published for each webinar."}</p>
          {data.webinars.map(w => (
            <article key={w.id} className="webinar">
              <h3>{w.title}</h3>
              <p className="muted">{[w.date, w.time].filter(Boolean).join(", ")}</p>
              {w.name && <p><strong>{w.name}</strong>{w.role ? `, ${w.role}` : ""}</p>}
              {w.people?.map(pe => <p key={pe.name}><strong>{pe.name}</strong>{pe.role ? `, ${pe.role}` : ""}</p>)}
              {w.note && <p className="muted">{w.note}</p>}
              {w.banner && <img src={pastImage(w.banner.file)} alt={w.banner.alt} width={w.banner.w} height={w.banner.h} loading="lazy" />}
              {w.agenda?.map(g => (
                <div key={g.heading} style={{ marginTop: 12 }}>
                  <h4>{g.heading}</h4>
                  <ul className="plain">{g.items.map(t => <li key={t}>{t}</li>)}</ul>
                </div>
              ))}
              {w.photos?.map(ph => <img key={ph.file} src={pastImage(ph.file)} alt={ph.alt} width={ph.w} height={ph.h} loading="lazy" style={ph.w < 500 ? { maxWidth: `min(${ph.w}px, 100%)` } : undefined} />)}
            </article>
          ))}
        </section>
      )}

      {data.photos?.length > 0 && (
        <section className="section" id="photos">
          <h2>Photos</h2>
          <div className="webinar">
            {data.photos.map(ph => <img key={ph.file} src={pastImage(ph.file)} alt={ph.alt} width={ph.w} height={ph.h} loading="lazy" />)}
          </div>
        </section>
      )}

      {data.committee?.length > 0 && (
        <section className="section" id="committee">
          <h2>Organising team</h2>
          <dl className="committee">
            {data.committee.map(c => (
              <div key={c.role}>
                <dt>{c.role}</dt>
                <dd>{c.names.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {data.logos?.length > 0 && (
        <section className="section" id="partners">
          <h2>Organisers, sponsors and partners</h2>
          {data.logos.map(g => <Logos key={g.title} title={g.title} logos={g.items} />)}
        </section>
      )}
    </>
  );
}
