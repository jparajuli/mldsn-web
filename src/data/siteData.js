import suryaPhoto from "../assets/team/surya-basnet.jpg";
import tejPhoto from "../assets/team/tej-shahi.jpg";
import sarbagyaPhoto from "../assets/team/sarbagya-shakya.jpg";
import ashokPhoto from "../assets/team/ashok-pant.jpg";
import jhanakPhoto from "../assets/team/jhanak-parajuli.jpg";
// ─── SITE DATA ────────────────────────────────────────────────────────────────
// Edit this file to update facts, mission, team members,
// timeline entries, and events without touching any component code.
// ─────────────────────────────────────────────────────────────────────────────

export const STATS = [
  { value: "2018", label: "Founded",             suffix: ""  },
  { value: "4",    label: "National Workshops",  suffix: ""  },
  { value: "12",   label: "Events Held",         suffix: "+" },
];

export const MISSION_ITEMS = [
  {
    icon: "◉",
    title: "Community & Events",
    desc: "Build a strong networking platform for AI, ML, and Data Science enthusiasts across Nepal and globally, while organizing impactful workshops, seminars, guest lectures, hackathons, and conferences.",
  },
  {
    icon: "◎",
    title: "Research & Innovation",
    desc: "Drive research excellence through publications, blogs, and peer-reviewed papers. Bridge the gap between industry and academia by supporting students and researchers.",
  },
  {
    icon: "◐",
    title: "Digital Nepal",
    desc: "Bridge the urban-rural divide by promoting AI, digital literacy, and technology-driven solutions for the inclusive development of rural Nepal.",
  },
  {
    icon: "◆",
    title: "Skill & Talent Development",
    desc: "Equip the next generation with industry-relevant skills through bootcamps, structured training programs, mentorship, and certification pathways in AI and Data Science.",
  },
];

export const TEAM = [
  { name: "Mr. Surya Bahadur Basnet",  role: "Principal",                               location: "Sankalpa College, Nepal",            url: "https://www.linkedin.com/in/surya-bdr-basnet-554859172/", initials: "SB", color: "#fb923c", photo: suryaPhoto },
  { name: "Dr. Tej Bahadur Shahi",     role: "Researcher",                              location: "CQUniversity, Australia",            url: "https://scholar.google.com/citations?user=t7kVlfIAAAAJ",  initials: "TS", color: "#34d399", photo: tejPhoto },
  { name: "Dr. Sarbagya Ratna Shakya", role: "Asst. Professor",                         location: "Eastern New Mexico University, USA", url: "https://sites.google.com/view/sarbagyashakya/home",       initials: "SR", color: "#a78bfa", photo: sarbagyaPhoto },
  { name: "Mr. Ashok Kumar Pant",      role: "CTO & Co-founder",                        location: "Treeleaf, Nepal",                    url: "https://www.linkedin.com/in/asokpant/",                   initials: "AP", color: "#f472b6", photo: ashokPhoto },
  { name: "Mr. Dilip Yogi",            role: "Application Architect",                   location: "USA",                                url: "https://www.linkedin.com/in/yogidilip/",                  initials: "DY", color: "#facc15" },
  { name: "Dr. Jhanak Parajuli",       role: "Sr. Data Scientist & Manager",            location: "Germany",                            url: "https://www.linkedin.com/in/jhanak-parajuli-41a29635/",   initials: "JP", color: "#4f9cf9", photo: jhanakPhoto,
    bio: "Director of Education at MounTech Solution, leading AI in School, workforce training and curriculum design for institutions. Also a senior data scientist and manager, based in Germany." },
];

export const TIMELINE = [
  { year: "2018", title: "Founded",                      desc: "Launched with the 1st National Workshop on Machine Learning and Data Science (May 9–11) in Kathmandu." },
  { year: "2019", title: "Webinars begin",               desc: "Started an online series with data science and AI speakers from Nepal and abroad." },
  { year: "2020", title: "National workshops go online", desc: "The 3rd and 4th national workshops (2020 and 2021) were held online." },
  { year: "2023", title: "International symposium",      desc: "A one-day symposium in Kathmandu with MounTech Solution, NAAMII and LTU." },
];

export const TIMELINE_COLORS = ["var(--accent)", "var(--accent2)", "var(--green)", "var(--orange)"];

// Newest first. Leave url as "" when there is no page for an event.
export const EVENTS = [
  { slug: "5th-national-workshop", year: "Upcoming", date: "Date to be announced", title: "5th National Workshop on Machine Learning and Data Science", type: "Workshop", accent: "var(--accent)", location: "", desc: "The next edition of our national workshop. Dates and programme will be announced soon.", url: "" },
  { slug: "agentic-ai-webinar-2026", year: "2026", date: "October 4, 2026", title: "Beyond Generative AI: Agentic AI and Autonomous Systems", type: "Webinar", accent: "var(--green)", location: "Online (Google Meet)", desc: "A joint session on the shift from single-prompt language models to multi-agent systems.", url: "" },
  { slug: "ai-webinar-2026", year: "2026", date: "September 2026", title: "Free Webinar on Artificial Intelligence", type: "Webinar", accent: "var(--green)", location: "Online", desc: "An introduction to AI and automation, with e-certificates for attendees.", url: "" },
  { slug: "ai-emerging-tech-workshop-2024", year: "2024", date: "April 20, 2024", title: "1-Day National Workshop on AI and Emerging Technologies", type: "Workshop", accent: "var(--accent)", location: "Model Institute of Technology, Bagbazar", desc: "Co-organised by MLDSN and Model Institute of Technology, Bagbazar.", url: "https://sites.google.com/view/mldsnorg/news-and-events/events/1day_workshop" },
  { slug: "ai-symposium-2023", year: "2023", date: "June 8, 2023", title: "International Symposium on AI, Machine Learning and Data Science", type: "Symposium", accent: "var(--accent2)", location: "Kathmandu", desc: "A one-day symposium organised by MLDSN, MounTech Solution, NAAMII and LTU.", url: "https://sites.google.com/view/mldsnorg/news-and-events/events/1day_symposium_ltu" },
  { slug: "ict-panel-2022", year: "2022", date: "February 13, 2022", title: "Virtual Panel Discussion and ICT Networking Session", type: "Panel", accent: "var(--orange)", location: "Online (Zoom)", desc: "Academia, government and industry met for discussion and career questions.", url: "" },
  { slug: "national-workshop-2021", year: "2021", date: "September 15–19, 2021", title: "4th National Workshop on Machine Learning and Data Science", type: "Workshop", accent: "var(--accent)", location: "Online", desc: "Five days with 4 keynotes and 24 guest speakers.", url: "https://sites.google.com/view/mldsnorg/news-and-events/events/nwmlds-2021" },
  { slug: "deep-neural-networks-webinar-2020", year: "2020", date: "September 2020", title: "Webinar on Deep Neural Networks", type: "Webinar", accent: "var(--green)", location: "Online", desc: "Dr. Remun Koirala (CEA-Leti, Grenoble) on the mathematics behind deep and convolutional networks.", url: "" },
  { slug: "mountech-webinars-2020", year: "2020", date: "April – September 2020", title: "MounTech Webinar Series 2020", type: "Webinar", accent: "var(--green)", location: "Online", desc: "Thirteen online webinars on machine learning, data science and software engineering.", url: "" },
  { slug: "national-workshop-2020", year: "2020", date: "July 30 – August 3, 2020", title: "3rd National Workshop on Machine Learning and Data Science", type: "Workshop", accent: "var(--accent)", location: "Online", desc: "Five days of papers, posters and group projects in NLP, computer vision and reinforcement learning.", url: "https://sites.google.com/view/mldsnorg/news-and-events/events/nwmlds-2020" },
  { slug: "spring-boot-workshop-2020", year: "2020", date: "April 2020", title: "Building REST APIs with Spring Boot", type: "Workshop", accent: "var(--accent)", location: "", desc: "Co-organised with the CSIT Association of Nepal, ASCOL IT Club and DWIT Software Club.", url: "" },
  { slug: "national-workshop-2019", year: "2019", date: "July 10–14, 2019", title: "2nd National Workshop on Machine Learning and Data Science", type: "Workshop", accent: "var(--accent)", location: "KIST College, Kamalpokhari, Kathmandu", desc: "Five days of hands-on machine learning and deep learning project work.", url: "https://sites.google.com/view/mldsnorg/news-and-events/events/nwmlds-2019" },
  { slug: "kathmandu-university-workshop-2018", year: "2018", date: "July 1–2, 2018", title: "2-Day Machine Learning Workshop at Kathmandu University", type: "Workshop", accent: "var(--accent)", location: "Dhulikhel", desc: "Held in collaboration with Kathmandu University.", url: "" },
  { slug: "national-workshop-2018", year: "2018", date: "May 9–11, 2018", title: "1st National Workshop on Machine Learning and Data Science", type: "Workshop", accent: "var(--orange)", location: "KIST College, Kathmandu", desc: "The three-day workshop that launched MLDSN Nepal.", url: "https://sites.google.com/view/mldsnorg/news-and-events/events/nwmlds-2018" },
];
