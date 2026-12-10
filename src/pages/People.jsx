import { TEAM } from "../data/siteData.js";

export default function People() {
  return (
    <div className="wrap page">
      <h1>People</h1>
      <p className="lede">We are volunteers: researchers, lecturers and engineers in Nepal and abroad. We run workshops, share what we know and help newcomers get started.</p>
      <ul className="people">
        {TEAM.map(m => (
          <li key={m.name}>
            {m.photo
              ? <img className="portrait" src={m.photo} alt="" width="96" height="96" loading="lazy" />
              : <span className="portrait initials" aria-hidden="true">{m.initials}</span>}
            <div>
              <h3>{m.url ? <a href={m.url} target="_blank" rel="noreferrer">{m.name}</a> : m.name}</h3>
              <p>{m.role}</p>
              <p className="muted">{m.location}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
