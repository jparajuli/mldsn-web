import { useState, useEffect, useRef } from "react";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/600.css";
import "@fontsource/mukta/700.css";
import "@fontsource/source-serif-4/400.css";
import "@fontsource/source-serif-4/600.css";
import "@fontsource/source-serif-4/700.css";
import "./styles/global.css";

import { Header, Footer } from "./components/Layout.jsx";
import { route } from "./routes.jsx";

export default function App({ initialPath }) {
  const [path, setPath] = useState(initialPath);
  const main = useRef(null);

  useEffect(() => {
    const show = () => {
      setPath(window.location.pathname);
      main.current?.focus({ preventScroll: true });
    };
    const go = url => {
      window.history.pushState(null, "", url);
      window.scrollTo(0, 0);
      show();
    };

    // Links shared before the redesign looked like /#/blog/kaggle
    const old = window.location.hash;
    if (old.startsWith("#/")) {
      window.history.replaceState(null, "", old.slice(1));
      show();
    }

    // Move between our own pages without reloading
    const onClick = e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a[href]");
      if (!a || a.target || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href.startsWith("/") || href.startsWith("//") || /\.\w+$/.test(href)) return;
      e.preventDefault();
      go(href);
    };
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", show);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", show);
    };
  }, []);

  const { section, title, view } = route(path);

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
