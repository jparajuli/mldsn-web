import { MISSION_ITEMS, TIMELINE, STATS } from "../data/siteData.js";
import { JoinBand } from "../components/Layout.jsx";

export default function About() {
  return (
    <>
      <div className="wrap page">
        <h1>About us</h1>
        <div className="prose">
          <p>Though machine learning and artificial intelligence existed from the 1960s, data science wasn't widely known until 2012. Within a decade it became one of the most demanded skillsets in industry and academia worldwide.</p>
          <p>Understanding this growing demand, we founded MLDSN Nepal (Machine Learning and Data Science Network Nepal) in 2018: a non-profit community where students, entrepreneurs, researchers and digital experts share knowledge, organise events, write blogs and advance the field across Nepal.</p>
          <p className="muted">{STATS.map(s => `${s.label}: ${s.value}${s.suffix}`).join(" · ")}</p>
        </div>

        <section className="section" style={{ marginTop: 24 }}>
          <h2>What we work on</h2>
          <div className="prose">
            {MISSION_ITEMS.map(item => (
              <p key={item.title}><strong>{item.title}.</strong> {item.desc}</p>
            ))}
            <p><a href="#/research-career">Research and careers</a></p>
          </div>
        </section>

        <section className="section">
          <h2>Our history</h2>
          <ul className="entries">
            {TIMELINE.map(t => (
              <li key={t.year}>
                <span className="key">{t.year}</span>
                <div><h3>{t.title}</h3><p>{t.desc}</p></div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <JoinBand />
    </>
  );
}
