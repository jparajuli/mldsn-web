import { useState, useEffect, useRef } from "react";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/600.css";
import "@fontsource/mukta/700.css";
import "@fontsource/source-serif-4/400.css";
import "@fontsource/source-serif-4/600.css";
import "@fontsource/source-serif-4/700.css";
import "./styles/global.css";

import { EVENTS } from "./data/siteData.js";
import { POSTS } from "./data/posts.js";
import { Header, Footer } from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Events from "./pages/Events.jsx";
import EventPage from "./pages/EventPage.jsx";
import Blog from "./pages/Blog.jsx";
import Article from "./pages/Article.jsx";
import People from "./pages/People.jsx";
import About from "./pages/About.jsx";
import Research from "./pages/Research.jsx";
import Join from "./pages/Join.jsx";
import CodeOfConduct from "./pages/CodeOfConduct.jsx";

const PAGES = { events: Events, blog: Blog, people: People, about: About, join: Join, "research-career": Research, "code-of-conduct": CodeOfConduct };

function route(hash) {
  let [section, id] = hash.replace(/^#\/?/, "").split("/");
  if (section === "team") section = "people"; // old links

  const post = section === "blog" && POSTS.find(p => p.id === id);
  if (post) return { section, title: post.title, view: <Article key={post.id} post={post} /> };
  const event = section === "events" && EVENTS.find(ev => ev.slug === id);
  if (event) return { section, title: event.title, view: <EventPage key={event.slug} event={event} /> };

  const Page = PAGES[section];
  if (!Page) return { section: "", title: "", view: <Home /> };
  const words = section === "research-career" ? "research and careers" : section.replaceAll("-", " ");
  const title = words[0].toUpperCase() + words.slice(1);
  return { section, title, view: <Page /> };
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash);
  const main = useRef(null);

  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash);
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const { section, title, view } = route(hash);

  useEffect(() => {
    document.title = title ? `${title} · MLDSN Nepal` : "MLDSN Nepal";
  }, [title]);

  return (
    <>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current.focus(); }}>Skip to content</a>
      <Header section={section} />
      <main id="main" ref={main} tabIndex="-1">{view}</main>
      <Footer />
    </>
  );
}
