import { EVENTS } from "./data/siteData.js";
import { POSTS } from "./data/posts.js";
import Home from "./pages/Home.jsx";
import Events from "./pages/Events.jsx";
import EventPage from "./pages/EventPage.jsx";
import Blog from "./pages/Blog.jsx";
import Article from "./pages/Article.jsx";
import People from "./pages/People.jsx";
import About from "./pages/About.jsx";
import Research from "./pages/Research.jsx";
import ResearchGroup from "./pages/ResearchGroup.jsx";
import CodeOfConduct from "./pages/CodeOfConduct.jsx";
import Account from "./pages/Account.jsx";
import Members from "./pages/Members.jsx";
import Announcements from "./pages/Announcements.jsx";
import Compose from "./pages/Compose.jsx";
import Write from "./pages/Write.jsx";
import WebEvent from "./pages/WebEvent.jsx";
import EventDesk from "./pages/EventDesk.jsx";
import Certificate from "./pages/Certificate.jsx";
import { WEB_EVENTS } from "./data/webEvents.js";
import Privacy from "./pages/Privacy.jsx";
import Terms from "./pages/Terms.jsx";
import NotFound from "./pages/NotFound.jsx";

// Fixed pages. The description is used by search engines and link previews.
export const PAGES = {
  "": { view: Home, title: "", description: "Machine Learning and Data Science Network Nepal: a non-profit community running workshops, webinars and learning resources since 2018." },
  events: { view: Events, title: "Events", description: "National workshops, symposiums and webinars run by MLDSN Nepal since 2018." },
  blog: { view: Blog, title: "Blog", description: "Articles on machine learning foundations, practical guides and research." },
  people: { view: People, title: "People", description: "The volunteers who run MLDSN Nepal." },
  about: { view: About, title: "About", description: "How MLDSN Nepal started, what we work on and our partnership with MounTech Solution." },
  research: { view: ResearchGroup, title: "Research Group", description: "The MLDSN Research Group: its leads and research themes." },
  "research-career": { view: Research, title: "Research and careers", description: "Research interests and ways to work with MLDSN Nepal." },
  "code-of-conduct": { view: CodeOfConduct, title: "Code of conduct", description: "What we expect from everyone who takes part in MLDSN Nepal." },
  privacy: { view: Privacy, title: "Privacy", description: "What MLDSN Nepal stores about you and the choices you have." },
  terms: { view: Terms, title: "Terms of service", description: "The terms for using the MLDSN Nepal website and member accounts." },
  // hidden: kept out of search engines and the sitemap
  write: { view: Write, title: "Write", description: "For MLDSN Nepal writers.", hidden: true },
  announcements: { view: Announcements, title: "Announcements", description: "News from MLDSN Nepal.", hidden: true },
  account: { view: Account, title: "Join or sign in", description: "Join MLDSN Nepal for free, or sign in to your member account." },
  "admin/members": { view: Members, title: "Members", description: "For MLDSN Nepal admins.", hidden: true },
  "admin/events": { view: EventDesk, title: "Run events", description: "For MLDSN Nepal organisers.", hidden: true },
  // Every certificate address shows this, then loads its own details (see vercel.json).
  "certificate-shell": { view: Certificate, title: "Certificate of attendance", description: "A certificate of attendance from MLDSN Nepal and MounTech Solution.", image: "/og/certificate.png", hidden: true },
  // Shown at /events/<name> until that page has been built (see vercel.json).
  "events-shell": { view: WebEvent, title: "Event", description: "An MLDSN Nepal event.", hidden: true },
  "admin/announcements": { view: Compose, title: "Send an announcement", description: "For MLDSN Nepal organisers.", hidden: true },
};

export function route(path) {
  const clean = path.replace(/^\/+|\/+$/g, "");
  if (clean.startsWith("admin/") && PAGES[clean]) {
    const Admin = PAGES[clean].view;
    return { section: "account", title: PAGES[clean].title, view: <Admin /> };
  }
  let [section = "", id, extra] = clean.split("/");
  if (section === "team") section = "people"; // old address
  const missing = { section: "", title: "Page not found", view: <NotFound /> };
  if (extra) return missing;

  if (id) {
    if (section === "blog") {
      const post = POSTS.find(p => p.id === id);
      return post ? { section, title: post.title, view: <Article key={post.id} post={post} /> } : missing;
    }
    if (section === "certificate") {
      return /^[0-9a-f]{32}$/.test(id) ? { section: "events", title: "Certificate of attendance", view: <Certificate key={id} code={id} /> } : missing;
    }
    if (section === "events") {
      const event = EVENTS.find(ev => ev.slug === id);
      if (event) return { section, title: event.title, view: <EventPage key={event.slug} event={event} /> };
      if (!/^[a-z0-9-]+$/.test(id)) return missing;
      const web = WEB_EVENTS.find(ev => ev.slug === id);
      return { section, title: web?.title ?? "Event", view: <WebEvent key={id} slug={id} initial={web} /> };
    }
    return missing;
  }

  const page = PAGES[section];
  if (!page) return missing;
  const Page = page.view;
  return { section, title: page.title, view: <Page /> };
}
