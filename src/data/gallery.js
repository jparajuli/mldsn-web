// Speaker photos shown on the home and events pages. Only add people who are happy to appear.
import hall from "../assets/events/kist-hall.jpg";
import talk from "../assets/events/kist-talk.jpg";
import audience from "../assets/events/kist-audience.jpg";
import laptops from "../assets/events/kist-laptops.jpg";
import discussion from "../assets/events/lecture-discussion.jpg";
import lectureHall from "../assets/events/lecture-hall.jpg";
import rawat from "../assets/events/nwmlds2021-rawat.jpg";
import shakya from "../assets/events/nwmlds2021-shakya.jpg";

// Entries without `src` show initials until a photo is added.
export const GALLERY = [
  { src: rawat,  name: "Prof. Dr. Danda B. Rawat",  note: "Keynote · Howard University" },
  { src: shakya, name: "Dr. Sarbagya Ratna Shakya", note: "Deep learning for basketball video" },
  { initials: "TS", name: "Dr. Tej Bahadur Shahi",  note: "Guest speaker and panel moderator" },
  { initials: "AP", name: "Mr. Ashok Kumar Pant",   note: "Guest speaker · Treeleaf Technologies" },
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
