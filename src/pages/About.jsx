import { MISSION_ITEMS, TIMELINE, STATS } from "../data/siteData.js";
import { JoinBand } from "../components/Layout.jsx";
import { ACADEMY_URL, FACEBOOK_URL, MOUNTECH_URL } from "../links.js";

export default function About() {
  return (
    <>
      <div className="wrap page">
        <h1>About us</h1>
        <div className="prose">
          <p>Though machine learning and artificial intelligence existed from the 1960s, data science wasn't widely known until 2012. Within a decade it became one of the most demanded skillsets in industry and academia worldwide.</p>
          <p>Understanding this growing demand, we founded MLDSN Nepal (Machine Learning and Data Science Network Nepal) in 2018: a non-profit community where students, entrepreneurs, researchers and digital experts share knowledge, organise events, write blogs and advance the field across Nepal.</p>
          <p className="muted">{STATS.map(s => `${s.label}: ${s.value}${s.suffix}`).join(" · ")}</p>
          <p><a href={FACEBOOK_URL} target="_blank" rel="noreferrer">Meet our members on Facebook</a> · <a href="#/code-of-conduct">Read our code of conduct</a></p>
        </div>

        <section className="section" style={{ marginTop: 24 }}>
          <h2>MLDSN and MounTech Solution</h2>
          <div className="prose">
            <p>MounTech Solution is an engineering consultancy in Kathmandu, registered as a company in 2019. It offers technology advice, applied AI and research, and training through MounTech Academy.</p>
            <p>MLDSN Nepal started with its first workshop in 2018 and is MounTech’s non-profit community partner. The community runs the National Workshop on Machine Learning and Data Science, co-organised with MounTech Solution.</p>
            <p><a href={MOUNTECH_URL} target="_blank" rel="noreferrer">mountech.com.np</a> · <a href={ACADEMY_URL} target="_blank" rel="noreferrer">MounTech Academy</a></p>
          </div>
        </section>

        <section className="section">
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
