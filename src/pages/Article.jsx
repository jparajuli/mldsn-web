import { POSTS } from "../data/posts.js";

export default function Article({ post }) {
  const others = POSTS.filter(p => p.id !== post.id).slice(0, 3);
  return (
    <div className="wrap page">
      <article className="article">
        <p><a href="#/blog">All posts</a></p>
        <h1>{post.title}</h1>
        <p className="lede">{post.excerpt}</p>
        <p className="byline">
          <strong>{post.author}</strong>{post.authorRole ? `, ${post.authorRole}` : ""}<br />
          {post.date} · {post.readTime} · {post.tag}
          {post.url && post.url !== "#" && <> · <a href={post.url} target="_blank" rel="noreferrer">View original</a></>}
        </p>
        <div className="article-body" dangerouslySetInnerHTML={{ __html: post.content }} />
        <section className="section" style={{ marginTop: 40 }}>
          <h2>Read next</h2>
          <ul className="post-list">
            {others.map(p => <li key={p.id}><a href={`#/blog/${p.id}`}>{p.title}</a></li>)}
          </ul>
        </section>
      </article>
    </div>
  );
}
