import { EMAIL } from "../links.js";

const TRACKS = [
  { area: "Nepali NLP", title: "Language technology", desc: "Datasets, translation and language models for Nepali and other low-resource languages." },
  { area: "Computer vision", title: "Agriculture", desc: "Lightweight models that help farmers spot crop disease from phone or drone images." },
  { area: "Predictive analytics", title: "Rural health", desc: "Data tools that could help health posts track and respond to illness early." },
];

export default function Research() {
  return (
    <div className="wrap page">
      <h1>Research and careers</h1>
      <p className="lede">We connect students in Nepal with researchers and professionals at home and abroad, so they can learn, collaborate and build a career.</p>
      <section className="section">
        <h2>Research interests</h2>
        <div className="prose">
          {TRACKS.map(t => (
            <p key={t.title}><strong>{t.title}</strong> ({t.area}). {t.desc}</p>
          ))}
        </div>
      </section>
      <section className="section">
        <h2>Research group</h2>
        <p className="prose">Meet the <a href="/research">MLDSN Research Group</a>, its leads and themes.</p>
      </section>
      <section className="section">
        <h2>Work with us</h2>
        <p className="prose">Are you a researcher, student group or company interested in one of these areas? Email us at <a href={`mailto:${EMAIL}`}>{EMAIL}</a>, or <a href="/account">join the network</a>.</p>
      </section>
    </div>
  );
}
