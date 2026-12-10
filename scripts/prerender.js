// Writes one HTML file per page (so links show a proper preview and pages load
// without waiting for JavaScript), plus the RSS feed and sitemap.
import fs from "node:fs";
import path from "node:path";
import { PAGES, POSTS, EVENTS, WEB_EVENTS, route, render } from "../dist-ssr/entry-server.js";

// Preview builds point at themselves; the live site uses its own domain.
const SITE = (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : process.env.SITE_URL || "https://mldsnnepal.org").replace(/\/$/, "");

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isoDate = d => (/\d{1,2}, \d{4}$/.test(d) ? new Date(`${d} 12:00 UTC`) : null); // "2025" has no day

const template = fs.readFileSync("dist/index.html", "utf8");

function page(urlPath, { description, image = "/og/default.jpg", post, hidden }) {
  const { title } = route(urlPath);
  const url = SITE + (urlPath === "/" ? "/" : urlPath);
  const date = post && isoDate(post.date);
  const meta = [
    `<title>${esc(title ? `${title} · MLDSN Nepal` : "MLDSN Nepal")}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="MLDSN Nepal blog" href="/rss.xml" />`,
    `<meta property="og:site_name" content="MLDSN Nepal" />`,
    `<meta property="og:type" content="${post ? "article" : "website"}" />`,
    `<meta property="og:title" content="${esc(title || "MLDSN Nepal")}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(/^https:/.test(image) ? image : SITE + image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(hidden ? [`<meta name="robots" content="noindex" />`] : []),
    ...(post ? [`<meta name="author" content="${esc(post.author)}" />`] : []),
    ...(date ? [`<meta property="article:published_time" content="${date.toISOString()}" />`] : []),
  ].join("\n    ");
  return template
    .replace(/<!--meta-->[\s\S]*<!--\/meta-->/, () => meta)
    .replace('<div id="root"></div>', () => `<div id="root">${render(urlPath)}</div>`);
}

function write(file, text) {
  const out = path.join("dist", file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, text);
}

const urls = [];
const add = (urlPath, info) => {
  if (!info.hidden) urls.push(urlPath);
  write(path.join(urlPath.slice(1), "index.html"), page(urlPath, info));
};

for (const [name, info] of Object.entries(PAGES)) add(`/${name}`, info);
for (const ev of EVENTS) add(`/events/${ev.slug}`, { description: `${ev.date}. ${ev.desc}` });
for (const ev of WEB_EVENTS) add(`/events/${ev.slug}`, { description: ev.summary });
for (const post of POSTS) {
  const card = `/og/${post.id}.png`;
  add(`/blog/${post.id}`, { description: post.excerpt, image: post.image || (fs.existsSync(`public${card}`) ? card : undefined), post });
}
write("404.html", page("/404", { description: "Page not found" }));

const items = POSTS.map(p => {
  const link = `${SITE}/blog/${p.id}`;
  const date = isoDate(p.date);
  return `  <item>
    <title>${esc(p.title)}</title>
    <link>${link}</link>
    <guid>${link}</guid>
    <description>${esc(p.excerpt)}</description>
${p.tags.map(t => `    <category>${esc(t)}</category>`).join("\n")}${date ? `\n    <pubDate>${date.toUTCString()}</pubDate>` : ""}
  </item>`;
}).join("\n");

write("rss.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>MLDSN Nepal blog</title>
  <link>${SITE}/blog</link>
  <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
  <description>${esc(PAGES.blog.description)}</description>
  <language>en</language>
${items}
</channel>
</rss>
`);

write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}${u}</loc></url>`).join("\n")}
</urlset>
`);

console.log(`Wrote ${urls.length} pages, rss.xml and sitemap.xml for ${SITE}`);
