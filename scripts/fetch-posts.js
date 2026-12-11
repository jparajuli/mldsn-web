// Before building: collects posts published on the website into one file, as safe HTML.
// If the database cannot be reached the build stops, so the live site keeps its posts.
import fs from "node:fs";
import { loadEnv } from "vite";
import { createRenderer, describe } from "../src/lib/markdown.js";

const env = { ...loadEnv("production", process.cwd(), "VITE_"), ...process.env };
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;
const out = "src/data/generated";
fs.rmSync(out, { recursive: true, force: true });

async function fetchPosts() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${url}/rest/v1/published_posts?select=*&publish_at=lte.${new Date().toISOString()}&order=sort&limit=1000&offset=${from}`,
      { headers: { apikey: key }, signal: AbortSignal.timeout(30000) });
    const data = await res.json();
    // Before the database has been set up for posts there is simply nothing to add.
    if (res.status === 404 && data.code === "PGRST205") return [];
    if (!res.ok) throw new Error(`Could not read published posts (${res.status} ${data.code ?? ""})`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

if (url && key) {
  const render = createRenderer({ safe: true });
  const posts = (await fetchPosts()).map(p => ({
    id: p.slug, title: p.title, excerpt: p.excerpt, tags: p.tags, author: p.author_name, authorRole: p.author_role,
    date: p.date, order: Number(p.sort), image: p.image || undefined, imageAlt: p.image_alt, fromWeb: true,
    ...describe(render(p.body)),
  }));
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(`${out}/posts.json`, JSON.stringify(posts));
  console.log(`Added ${posts.length} posts written on the website`);
}

// Published and cancelled events, so their pages are written out like any other.
async function fetchEvents() {
  const res = await fetch(`${url}/rest/v1/events?select=*,event_sessions(starts_at,minutes)&status=neq.draft&order=created_at.desc&limit=200`,
    { headers: { apikey: key }, signal: AbortSignal.timeout(30000) });
  const data = await res.json();
  if (res.status === 404 && data.code === "PGRST205") return []; // not set up yet
  if (!res.ok) throw new Error(`Could not read events (${res.status} ${data.code ?? ""})`);
  return data;
}

if (url && key) {
  const events = await fetchEvents();
  fs.writeFileSync(`${out}/events.json`, JSON.stringify(events));
  console.log(`Added ${events.length} events`);
}
