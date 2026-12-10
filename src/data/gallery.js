// Speaker photos shown on the home and events pages. Only add people who are happy to appear.
import hall from "../assets/events/kist-hall.jpg";
import talk from "../assets/events/kist-talk.jpg";
import audience from "../assets/events/kist-audience.jpg";
import laptops from "../assets/events/kist-laptops.jpg";
import discussion from "../assets/events/lecture-discussion.jpg";
import lectureHall from "../assets/events/lecture-hall.jpg";
import maskey from "../assets/events/nwmlds2021-maskey.jpg";
import pant from "../assets/events/nwmlds2021-pant.jpg";
import aryal from "../assets/events/nwmlds2021-aryal.jpg";
import agriculture from "../assets/events/nwmlds2021-agriculture.jpg";
import dataTalk from "../assets/events/nwmlds2021-data.jpg";
import fiveG from "../assets/events/nwmlds2021-5g.jpg";
import education from "../assets/events/nwmlds2021-education.jpg";
import graphs from "../assets/events/nwmlds2021-graphs.jpg";
import trustworthy from "../assets/events/nwmlds2021-trustworthy.jpg";
import policy from "../assets/events/nwmlds2021-policy.jpg";
import sectors from "../assets/events/nwmlds2021-sectors.jpg";
import rawat from "../assets/events/nwmlds2021-rawat.jpg";
import shakya from "../assets/events/nwmlds2021-shakya.jpg";

// Talk snapshots. The home page shows the first four; the events page shows all.
// Entries without `src` show initials until a photo is added.
export const GALLERY = [
  { src: rawat,       name: "Prof. Dr. Danda B. Rawat",  note: "Keynote · Howard University" },
  { src: maskey,      name: "Dr. Sameer Maskey",         note: "Keynote · Fusemachines" },
  { src: shakya,      name: "Dr. Sarbagya Ratna Shakya", note: "Deep learning for basketball video" },
  { src: pant,        name: "Mr. Ashok Kumar Pant",      note: "Strong AI · Treeleaf Technologies" },
  { src: aryal,       name: "Sunil Aryal",               note: "Robust and flexible machine learning · Deakin University" },
  { src: agriculture, name: "Prof. Dr. Manoj Karkee",    note: "AI and cyber-physical systems in agriculture" },
  { src: dataTalk,    name: "Data optimization",         note: "National Workshop 2021" },
  { src: fiveG,       name: "Next generation networks",  note: "National Workshop 2021" },
  { src: trustworthy, name: "Trustworthy and responsible AI", note: "Keynote slide · Howard University" },
  { src: education,   name: "AI in education", note: "National Workshop 2021" },
  { src: graphs,      name: "Graph neural networks", note: "National Workshop 2021" },
  { src: policy,      name: "AI policy and workforce", note: "National Workshop 2021" },
  { src: sectors,     name: "Government, industry and academia", note: "National Workshop 2021" },
  { initials: "TS",   name: "Dr. Tej Bahadur Shahi",     note: "Guest speaker and panel moderator" },
];

export const HERO_PHOTO = { src: hall, alt: "Participants working in groups at a National Workshop in KIST College, Kathmandu" };

export const KIST_PHOTOS = [
  { src: talk,     alt: "A speaker presenting to participants" },
  { src: audience, alt: "Participants listening to a session" },
  { src: laptops,  alt: "Hands-on session with laptops" },
];

export const LECTURE_PHOTOS = [
  { src: discussion,  alt: "A speaker talking with a full audience of students" },
  { src: lectureHall, alt: "Students filling a lecture hall during a session" },
];
