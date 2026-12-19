import { EMAIL } from "../links.js";
import tejPhoto from "../assets/team/tej-shahi.jpg";
import sarbagyaPhoto from "../assets/team/sarbagya-shakya.jpg";

const LEADS = [
  { name: "Dr. Tej Bahadur Shahi", role: "Researcher, MLDSN", url: "https://scholar.google.com/citations?user=t7kVlfIAAAAJ", photo: tejPhoto },
  { name: "Dr. Sarbagya Ratna Shakya", role: "Assistant Professor, Eastern New Mexico University, USA", url: "https://sites.google.com/view/sarbagyashakya/home", photo: sarbagyaPhoto },
];

const THEMES = [
  { title: "Nepali language technology", lead: "Tej Bahadur Shahi", desc: "Text classification, sentiment analysis and language tools for Nepali." },
  { title: "AI for agriculture and remote sensing", lead: "Tej Bahadur Shahi", desc: "Satellite and image data for crops, fruit and the land around us." },
  { title: "Medical and health AI", lead: "Tej Bahadur Shahi and Sarbagya Ratna Shakya", desc: "Models that learn from medical images and health data." },
  { title: "Edge AI, TinyML and IoT", lead: "Sarbagya Ratna Shakya", desc: "Small models that run on low-power devices and sensors." },
  { title: "Forecasting", lead: "Tej Bahadur Shahi and Sarbagya Ratna Shakya", desc: "Prediction methods for finance and the environment." },
];

export default function ResearchGroup() {
  return (
    <div className="wrap page">
      <h1>MLDSN Research Group</h1>
      <p className="lede">A group of researchers in the MLDSN community working on machine learning and data science problems that matter in Nepal and beyond.</p>
      <section className="section">
        <h2>Group leads</h2>
        <ul className="people">
          {LEADS.map(m => (
            <li key={m.name}>
              <img className="portrait" src={m.photo} alt="" width="96" height="96" loading="lazy" />
              <div>
                <h3><a href={m.url} target="_blank" rel="noreferrer">{m.name}</a></h3>
                <p>{m.role}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="section">
        <h2>Research themes</h2>
        <div className="prose">
          {THEMES.map(t => (
            <p key={t.title}><strong>{t.title}.</strong> {t.desc} <span className="muted">Led by {t.lead}.</span></p>
          ))}
        </div>
      </section>
      <section className="section">
        <h2>Take part</h2>
        <p className="prose">Students, researchers and companies who would like to work with the group can write to us at <a href={`mailto:${EMAIL}?subject=MLDSN%20Research%20Group`}>{EMAIL}</a>, or <a href="/account">join the community</a>. More about <a href="/research-career">research and careers</a>.</p>
      </section>
    </div>
  );
}
