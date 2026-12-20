import suryaPhoto from "../assets/team/surya-basnet.jpg";
import tejPhoto from "../assets/team/tej-shahi.jpg";
import sarbagyaPhoto from "../assets/team/sarbagya-shakya.jpg";
import ashokPhoto from "../assets/team/ashok-pant.jpg";
import dilipPhoto from "../assets/team/dilip-yogi.jpg";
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
  { name: "Dr. Tej Bahadur Shahi",     role: "Researcher",                              location: "MLDSN",                                      url: "https://scholar.google.com/citations?user=t7kVlfIAAAAJ",  initials: "TS", color: "#34d399", photo: tejPhoto },
  { name: "Dr. Sarbagya Ratna Shakya", role: "Asst. Professor",                         location: "Eastern New Mexico University, USA", url: "https://sites.google.com/view/sarbagyashakya/home",       initials: "SR", color: "#a78bfa", photo: sarbagyaPhoto },
  { name: "Mr. Ashok Kumar Pant",      role: "CTO & Co-founder",                        location: "Treeleaf, Nepal",                    url: "https://www.linkedin.com/in/asokpant/",                   initials: "AP", color: "#f472b6", photo: ashokPhoto },
  { name: "Mr. Dilip Yogi",            role: "Application Architect",                   location: "USA",                                url: "https://www.linkedin.com/in/yogidilip/",                  initials: "DY", color: "#facc15", photo: dilipPhoto },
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
  { slug: "ncit-guest-session-2026", year: "2026", date: "December 11, 2026", title: "Special Guest Session: Advanced AI and Research in Computer Engineering", type: "Session", accent: "var(--accent2)", location: "Nepal College of Information Technology (NCIT), Lalitpur", desc: "A guest session by Tej Bahadur Shahi for M.E. Computer Engineering students, organised by Mountech Solution.", url: "" },
  { slug: "agentic-ai-webinar-2026", year: "2026", date: "October 4, 2026", title: "Beyond Generative AI: Agentic AI and Autonomous Systems", type: "Panel", accent: "var(--green)", location: "Online (Google Meet)", desc: "A joint session on the shift from single-prompt language models to multi-agent systems.", url: "" },
  { slug: "python-visual-storytelling-ltu-2025", year: "2025", date: "Ashoj 31 – Kartik 2 (October 2025)", title: "Expert Session on The Power of Python in Visual Storytelling", type: "Session", accent: "var(--accent2)", location: "Lumbini Technological University, Banke", desc: "An expert session by Surya Basnet at the Institute of Engineering and Information Technology.", url: "" },
  { slug: "research-publication-workshop-ltu-2025", year: "2025", date: "February 22, 2025", title: "One Day Workshop for Faculty Members on Research Practices and Publication Strategies", type: "Workshop", accent: "var(--accent)", location: "Lumbini Technological University, Nepalgunj, Banke", desc: "A workshop by Dr. Tej B. Shahi on research practices and publication strategies in higher studies: from ideas to impact.", url: "" },
  { slug: "data-science-overview-sms-tu-2024", year: "2024", date: "April 15, 2024", title: "Data Science: Overview and Applications", type: "Lecture", accent: "var(--accent2)", location: "School of Mathematical Sciences, Tribhuvan University", desc: "A lecture by Dr. Jhanak Parajuli.", url: "" },
  { slug: "ai-emerging-tech-workshop-2024", year: "2024", date: "April 20, 2024", title: "1-Day National Workshop on AI and Emerging Technologies", type: "Workshop", accent: "var(--accent)", location: "Model Institute of Technology, Bagbazar", desc: "Co-organised by MLDSN and Model Institute of Technology, Bagbazar.", url: "" },
  { slug: "ai-symposium-2023", year: "2023", date: "June 8, 2023", title: "International Symposium on AI, Machine Learning and Data Science", type: "Symposium", accent: "var(--accent2)", location: "Kathmandu", desc: "A one-day symposium organised by MLDSN, MounTech Solution, NAAMII and LTU.", url: "" },
  { slug: "mountech-training-kist-2022", year: "2022", date: "June 20, 2022", title: "MounTech Training at KIST College", type: "Training", accent: "var(--green)", location: "KIST College, Kamalpokhari, Kathmandu", desc: "Two on-premises sessions: logic building, Golang and Docker, and cloud computing with AWS and microservices.", url: "" },
  { slug: "knowledge-sharing-session-2022", year: "2022", date: "May 21, 2022", title: "A Knowledge Sharing Session on Machine Learning, Data Science, IT and Academia", type: "Webinar", accent: "var(--green)", location: "Online", desc: "Connect and learn from experts.", url: "" },
  { slug: "ict-panel-2022", year: "2022", date: "February 13, 2022", title: "Virtual Panel Discussion and ICT Networking Session", type: "Panel", accent: "var(--orange)", location: "Online (Zoom)", desc: "Academia, government and industry met for discussion and career questions.", url: "" },
  { slug: "mountech-online-courses", year: "2021", date: "2020 – 2021", title: "MounTech Online Training Courses", type: "Training", accent: "var(--accent2)", location: "Online", desc: "Machine learning and data science, Python, PHP, Laravel, Flutter and Oracle Database courses.", url: "" },
  { slug: "cloud-computing-aws-webinar-2021", year: "2021", date: "January 17, 2021", title: "Webinar on Cloud Computing with AWS", type: "Webinar", accent: "var(--green)", location: "Online", desc: "The basics and essentials of AWS, with Dilip Yogi.", url: "" },
  { slug: "national-workshop-2021", year: "2021", date: "September 15–19, 2021", title: "4th National Workshop on Machine Learning and Data Science", type: "Workshop", accent: "var(--accent)", location: "Online", desc: "Five days with 4 keynotes and 24 guest speakers.", url: "" },
  { slug: "panel-research-opportunities-2020", year: "2020", date: "October 3, 2020", title: "Panel Discussion: Research Opportunities and Scopes for Prospective Students", type: "Panel", accent: "var(--orange)", location: "Online", desc: "Seven panelists on research opportunities and scopes for prospective students.", url: "" },
  { slug: "panel-discussion-2020", year: "2020", date: "June 7, 2020", title: "Panel Discussion on ML, DS & AI: Industry and Research Perspectives", type: "Panel", accent: "var(--orange)", location: "Online", desc: "Six panelists and two moderators on careers, projects, startups and research.", url: "" },
  { slug: "mountech-webinars-2020", year: "2020", date: "April – October 2020", title: "MounTech Webinar Series 2020", type: "Webinar", accent: "var(--green)", location: "Online", desc: "Sixteen online webinars on machine learning, data science and software engineering.", url: "" },
  { slug: "national-workshop-2020", year: "2020", date: "July 30 – August 3, 2020", title: "3rd National Workshop on Machine Learning and Data Science", type: "Workshop", accent: "var(--accent)", location: "Online", desc: "Five days of papers, posters and group projects in NLP, computer vision and reinforcement learning.", url: "" },
  { slug: "ascol-it-club-talk-2020", year: "2020", date: "January 3, 2020", title: "Talk on Data Science and Machine Learning, ASCOL IT Club", type: "Talk", accent: "var(--accent2)", location: "Amrit Campus", desc: "A talk by Dr. Jhanak Parajuli and Mr. Tej B. Shahi for 90+ students, with the ASCOL IT Club.", url: "" },
  { slug: "national-workshop-2019", year: "2019", date: "July 10–14, 2019", title: "2nd National Workshop on Machine Learning and Data Science", type: "Workshop", accent: "var(--accent)", location: "KIST College, Kamalpokhari, Kathmandu", desc: "Five days of hands-on machine learning and deep learning project work.", url: "" },
  { slug: "national-workshop-2018", year: "2018", date: "May 9–11, 2018", title: "1st National Workshop on Machine Learning and Data Science", type: "Workshop", accent: "var(--orange)", location: "KIST College, Kathmandu", desc: "The three-day workshop that launched MLDSN Nepal.", url: "" },
];
