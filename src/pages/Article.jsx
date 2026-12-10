import { useEffect } from "react";
import { POSTS } from "../data/posts.js";
import { TEAM } from "../data/siteData.js";

// An author named like someone on the People page gets their photo.
const plain = name => name.replace(/^(Dr|Mr|Mrs|Ms|Prof)\.?\s+/i, "").toLowerCase();

export default function Article({ post }) {
  useEffect(() => {
    if (post.hasMath) import("katex/dist/katex.min.css");
  }, [post.hasMath]);

  const person = TEAM.find(m => plain(m.name) === plain(post.author));
  const related = POSTS.filter(p => p.id !== post.id)
    .sort((a, b) => Number(b.tags.some(t => post.tags.includes(t))) - Number(a.tags.some(t => post.tags.includes(t))))
    .slice(0, 3);

  return (
    <div className="wrap page">
      <article className="article">
        <p><a href="/blog">All posts</a></p>
        <h1>{post.title}</h1>
        <p className="lede">{post.excerpt}</p>
        <div className="byline">
          {person?.photo && <img src={person.photo} alt="" width="56" height="56" />}
          <p>
            <strong>{post.author}</strong>{post.authorRole ? `, ${post.authorRole}` : ""}<br />
            {post.date} · {post.readTime} · {post.tags.map((t, i) => (
              <span key={t}>{i > 0 && ", "}<a href={`/blog?tag=${encodeURIComponent(t)}`}>{t}</a></span>
            ))}
          </p>
        </div>
        {post.image && <img className="lead-image" src={post.image} alt={post.imageAlt || ""} />}
        <div className="article-body" dangerouslySetInnerHTML={{ __html: post.html }} />
        <section className="section" style={{ marginTop: 40 }}>
          <h2>Read next</h2>
          <ul className="post-list">
            {related.map(p => <li key={p.id}><a href={`/blog/${p.id}`}>{p.title}</a></li>)}
          </ul>
        </section>
      </article>
    </div>
  );
}
