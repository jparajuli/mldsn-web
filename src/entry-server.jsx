// Used only at build time, by scripts/prerender.js, to write each page as HTML.
import { renderToString } from "react-dom/server";
import App from "./App.jsx";

export { PAGES, route } from "./routes.jsx";
export { POSTS } from "./data/posts.js";
export { EVENTS } from "./data/siteData.js";
export { WEB_EVENTS } from "./data/webEvents.js";
export const render = path => renderToString(<App initialPath={path} />);
