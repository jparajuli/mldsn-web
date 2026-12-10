import { useState } from "react";
import { POSTS } from "../data/posts.js";
import { PostMeta } from "../components/Lists.jsx";
import { EMAIL } from "../links.js";

export default function Blog() {
  const [filter, setFilter] = useState("All");
  const tags = ["All", ...new Set(POSTS.map(p => p.tag))];
  const shown = filter === "All" ? POSTS : POSTS.filter(p => p.tag === filter);

  return (
    <div className="wrap page">
      <h1>Blog</h1>
      <p className="lede">Articles on machine learning foundations, practical guides and research.</p>
      <div className="filters" role="group" aria-label="Filter by topic">
        {tags.map(t => (
          <button key={t} type="button" aria-pressed={filter === t} onClick={() => setFilter(t)}>{t}</button>
        ))}
      </div>
      <ul className="post-list">
        {shown.map(post => (
          <li key={post.id}>
            <h3><a href={`#/blog/${post.id}`}>{post.title}</a></h3>
            <p>{post.excerpt}</p>
            <PostMeta post={post} />
          </li>
        ))}
      </ul>
      <p style={{ marginTop: 28 }}>Would you like to write for us? Send your idea to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
    </div>
  );
}
