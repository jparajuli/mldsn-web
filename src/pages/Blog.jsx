import { useState, useEffect } from "react";
import { POSTS } from "../data/posts.js";
import { PostMeta } from "../components/Lists.jsx";
import { EMAIL } from "../links.js";

const SEARCHABLE = new Map(POSTS.map(p => [p.id, [p.title, p.excerpt, p.author, ...p.tags, p.text].join(" ").toLowerCase()]));
const TAGS = [...new Set(POSTS.flatMap(p => p.tags))];

export default function Blog() {
  const [tag, setTag] = useState("");
  const [query, setQuery] = useState("");

  // /blog?tag=Mathematics opens with that topic selected
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("tag");
    if (TAGS.includes(asked)) setTag(asked);
  }, []);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = POSTS.filter(p => (!tag || p.tags.includes(tag)) && words.every(w => SEARCHABLE.get(p.id).includes(w)));

  return (
    <div className="wrap page">
      <h1>Blog</h1>
      <p className="lede">Articles on machine learning foundations, practical guides and research. Also available as an <a href="/rss.xml">RSS feed</a>.</p>

      <label className="search">Search the blog
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <div className="filters" role="group" aria-label="Filter by topic">
        {["", ...TAGS].map(t => (
          <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(t)}>{t || "All"}</button>
        ))}
      </div>

      <p className="muted" role="status">{shown.length === 0 ? "No posts match. Try another word or topic." : (words.length || tag) ? `${shown.length} of ${POSTS.length} posts` : ""}</p>
      <ul className="post-list">
        {shown.map(post => (
          <li key={post.id}>
            <h3><a href={`/blog/${post.id}`}>{post.title}</a></h3>
            <p>{post.excerpt}</p>
            <PostMeta post={post} />
          </li>
        ))}
      </ul>
      <p style={{ marginTop: 28 }}>Would you like to write for us? Send your idea to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
    </div>
  );
}
