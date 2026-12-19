import { EMAIL } from "../links.js";
import { GALLERY } from "../data/gallery.js";
import PastEventSections from "../components/PastEventSections.jsx";
import { PAST_EVENTS } from "../data/pastEvents/index.js";
import POSTER_2021 from "../assets/events/nwmlds2021-poster.jpg";
import POSTER_2018 from "../assets/events/nwmlds2018-poster.jpg";
import POSTER_2023 from "../assets/events/symposium2023-poster.jpg";
import POSTER_2024A from "../assets/events/workshop2024-speakers.jpg";
import POSTER_2024B from "../assets/events/workshop2024-organisers.jpg";
import POSTER_2020 from "../assets/events/nwmlds2020-poster.jpg";
import POSTER_AGENTIC from "../assets/events/past/agentic-2026/banner.jpg";
import POSTER_PANEL from "../assets/events/past/panel-2020/poster.jpg";
import POSTER_RESEARCH from "../assets/events/past/panel-research-2020/poster.jpg";
import POSTER_LTUF from "../assets/events/past/ltu-faculty-2025/banner.jpg";
import POSTER_NCIT from "../assets/events/past/ncit-2026/poster.jpg";
import POSTER_ASCOL from "../assets/events/past/ascol-2020/poster.jpg";
import POSTER_ICT from "../assets/events/past/ict-panel-2022/banner.jpg";
import POSTER_LTU25 from "../assets/events/past/ltu-2025/banner.jpg";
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
  "national-workshop-2018": {
    poster: {
      src: POSTER_2018, width: 1201, height: 840,
      alt: "Poster for the National Workshop on Machine Learning and Data Science, 2018, 9 to 11 May 2018, Wednesday to Friday, 11:00 AM to 4:00 PM, at KIST College, Kamalpokhari, Kathmandu. It names the instructors: Dr. Jhanak Parajuli (Msg systems ag, Hamburg, Germany), Mr. Tej Bahadur Shahi (Tribhuvan University), Mr. Ashok Kumar Pant (Treeleaf Pvt. Ltd.) and Mr. Surya Basnet (KIST College). The daily plan covers the basics of machine learning and supervised learning on day 1, supervised and unsupervised learning on day 2, and neural networks and deep learning on day 3.",
    },
  },
  "ai-symposium-2023": {
    poster: {
      src: POSTER_2023, width: 1280, height: 914,
      alt: "Poster for the Symposium on Artificial Intelligence, Machine Learning and Data Science, Thursday 8 June 2023, 10:00 AM to 5:00 PM. Speakers include Prof. Dr. Binod Prasad Dhakal, vice-chancellor of Lumbini Technological University, Kirti Kusum Joshi, Ashok Kumar Pant, Ashutosh Modi of IIT Kanpur, Binod Bhattarai, Bishesh Khanal and Jhanak Parajuli. Surya Basnet is the programme manager. The organiser is Lumbini Technological University, with NAAMII, MounTech Solution and MLDSN as partners.",
    },
  },
  "ai-emerging-tech-workshop-2024": {
    posters: [
      {
        src: POSTER_2024A, width: 1080, height: 1272, narrow: true,
        alt: "Poster for the one day workshop on AI and emerging technology, 20 April 2024, 8:00 AM to 4:00 PM, at Model Institute of Technology, Bagbazar. Speakers: Ashok Pant, Amir Rajak, Sarbagya Shakya, Surya Basnet, Tej Shahi, Rakesh Katuwal, Dilip Yogi, Dilli Sharma, Yogen Rai and Jhanak Parajuli. The agenda covers machine learning, deep learning, data science, generative AI, smart city and AI, agriculture and AI, and bio-medical and AI.",
      },
      {
        src: POSTER_2024B, width: 1280, height: 632,
        alt: "Poster for the one day AI and emerging technology workshop on April 20 at 8 AM. Organisers are MLDSN, MounTech Solution, the CAN Federation ICT Education, Skill and Training Committee and Model Institute of Technology. The poster also shows the logos of the colleges that supported the workshop.",
      },
    ],
  },
  "agentic-ai-webinar-2026": {
    poster: {
      src: POSTER_AGENTIC, width: 1200, height: 1056,
      alt: "Banner for the panel discussion Beyond Generative AI: The Rise of Agentic AI and Autonomous Systems, Sunday 4 October 2026, 5:00 PM to 7:00 PM, on Google Meet, organised by MounTech Solution and MLDSN. Twelve panelists: Jhanak Parajuli, Bal Krishna Bal, Dhiraj Kedar Pandey, Tej Bahadur Shahi, Sarbagya Ratna Shakya, Dilli Sharma, Rakesh Katuwal, Dilip Yogi, Ashok Pant, Amir Rajak, Puran Adhikari and Surya Basnet.",
    },
  },
  "panel-discussion-2020": {
    poster: {
      src: POSTER_PANEL, width: 1200, height: 1120,
      alt: "Poster for the panel discussion ML, DS & AI: Industry and Research Perspectives, Sunday 7 June 2020, 5:30 PM to 7:30 PM Nepal Time. Panelists: Dr. Rakesh Katuwal, Dr. Paras Tiwari, Riwaj Sapkota, Vivek Pandey, Ashok Pant and Shishir Pokharel. Moderators: Dr. Jhanak Parajuli and Surya B Basnet. Sponsored by Veniqa, New York.",
    },
  },
  "panel-research-opportunities-2020": {
    poster: {
      src: POSTER_RESEARCH, width: 1200, height: 1121,
      alt: "Poster for the panel discussion Research Opportunities and Scopes for Prospective Students, Saturday 3 October 2020, 5:00 PM to 7:00 PM NPT. Panelists: Dr. Sunil Aryal, Dr. Arjun Neupane, Tej Shahi, Dr. Yadav Sharma Bajgai, Dr. Jhanak Parajuli, Dr. Binod Bhattarai and Dr. Yash Raj Shrestha. Media partner: TechPana.",
    },
  },
  "ascol-it-club-talk-2020": {
    poster: {
      src: POSTER_ASCOL, width: 712, height: 400,
      alt: "Poster for the Talk on Data Science and Machine Learning, 3 January 2020, 8:00 to 10:00, Amrit Campus, by the ASCOL IT Club with MLDSN. Speakers: Dr. Jhanak Parajuli and Mr. Tej B. Shahi, Lecturer, Computer Science, Tribhuvan University, Nepal.",
    },
  },
  "ncit-guest-session-2026": {
    poster: {
      src: POSTER_NCIT, width: 864, height: 1152, narrow: true,
      alt: "Poster for the Special Guest Session Advanced Artificial Intelligence and Research in Computer Engineering for M.E. Computer Engineering students, with guest speaker Tej Bahadur Shahi, 11 December, 5:30 PM onwards, Seminar Hall, NCIT, Balkumari, Lalitpur. Organized and powered by Mountech Solution.",
    },
  },
  "research-publication-workshop-ltu-2025": {
    poster: {
      src: POSTER_LTUF, width: 1200, height: 676,
      alt: "Title slide of the One Day Workshop for Faculty Members on Research Practices and Publication Strategies in Higher Studies: From Ideas to Impact, 22 February 2025, Lumbini Technological University, Nepalgunj, Banke.",
    },
  },
  "ict-panel-2022": {
    poster: {
      src: POSTER_ICT, width: 695, height: 630, narrow: true,
      alt: "Banner for a virtual panel discussion and networking session on Industry, Academia and Government Tie Up in ICT, by MounTech Solution and MLDSN. Speakers and panelists have diverse backgrounds with broader experience and expertise in all areas of ICT.",
    },
  },
  "python-visual-storytelling-ltu-2025": {
    poster: {
      src: POSTER_LTU25, width: 940, height: 722, narrow: true,
      alt: "Banner for the Expert Session on The Power of Python in Visual Storytelling at Lumbini Technological University, Institute of Engineering and Information Technology, with speaker Surya Basnet of Mountech Solution Pvt. Ltd. Ashoj 31, 7:00 to 8:30 PM, and Kartik 1 and 2, 9:30 to 11:30 AM, at Dhambojhi, Nepalgunj-1, Banke.",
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
  const { poster, posters = [], talks = [] } = EXTRAS[event.slug] || {};
  const banners = poster ? [poster] : posters;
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

      {banners.map(b => (
        <figure key={b.src} className="poster" style={{ marginTop: 32, maxWidth: b.narrow ? 560 : undefined }}>
          <img src={b.src} alt={b.alt} width={b.width} height={b.height} />
        </figure>
      ))}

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
