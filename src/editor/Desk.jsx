// The list of posts, and the one being edited.
import { useEffect, useState } from "react";
import Post, { STATUS } from "./Post.jsx";
import { POSTS } from "../data/posts.js";

// Posts kept as files, with their unchanged text. Loaded only when someone edits one.
const sources = import.meta.glob("../../content/blog/*.md", { as: "raw" });
const bodyOf = text => text.replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n/, "");

export default function Desk({ supabase, profile, role }) {
  const staff = role !== "member";
  const asked = new URLSearchParams(window.location.search).get("post");
  const [open, setOpen] = useState(asked);
  const [list, setList] = useState(null);
  const [note, setNote] = useState("");

  const show = id => {
    setOpen(id);
    window.history.replaceState(null, "", id ? `/write?post=${id}` : "/write");
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    if (open) return;
    let live = true;
    supabase.from("posts").select("id, title, status, slug, author_id, author_name, updated_at").order("updated_at", { ascending: false }).limit(200)
      .then(({ data, error }) => { if (live) error ? setNote("Could not load posts. Reload the page.") : setList(data); });
    return () => { live = false; };
  }, [supabase, open]);

  if (open) return <Post key={open} supabase={supabase} userId={profile.id} role={role} id={open} onClose={() => show(null)} />;

  async function start() {
    const { data, error } = await supabase.from("posts").insert({ author_name: profile.full_name || "" }).select("id").single();
    error ? setNote("Could not start a post. Please try again.") : show(data.id);
  }

  async function editFile(p) {
    setNote("");
    try {
      const text = await sources[`../../content/blog/${p.id}.md`]();
      const { data, error } = await supabase.rpc("import_post", {
        address: p.id, title: p.title, excerpt: p.excerpt, tags: p.tags, author_name: p.author,
        author_role: p.authorRole || "", body: bodyOf(text), date: p.date, sort: p.order,
      });
      if (error) throw error;
      show(data);
    } catch { setNote("Could not open that post. Please try again."); }
  }

  const group = (title, rows, empty) => (
    <section className="section">
      <h2>{title}</h2>
      {!rows.length && <p className="muted">{empty}</p>}
      <ul className="member-list">
        {rows.map(p => (
          <li key={p.id}>
            <div>
              <strong>{p.title || "(no title)"}</strong>
              <div className="muted">{STATUS[p.status]}{p.author_name && ` · ${p.author_name}`}</div>
            </div>
            <button className="button quiet" onClick={() => show(p.id)}>Open</button>
          </li>
        ))}
      </ul>
    </section>
  );

  const imported = new Set(list?.map(p => p.slug));
  const files = POSTS.filter(p => sources[`../../content/blog/${p.id}.md`] && !imported.has(p.id) && !p.fromWeb);

  return (
    <>
      <p className="actions"><button className="button" onClick={start}>New post</button></p>
      {note && <p className="error" role="alert">{note}</p>}
      {!list ? <p className="muted" role="status">Loading…</p> : <>
        {staff && group("Waiting for review", list.filter(p => p.status === "submitted"), "Nothing is waiting.")}
        {group("Your posts", list.filter(p => p.author_id === profile.id), "You have not written anything yet.")}
        {staff && group("Everything else", list.filter(p => p.author_id !== profile.id && p.status !== "submitted"), "Nothing else.")}
      </>}
      {staff && list && files.length > 0 && (
        <details>
          <summary>Update an older post</summary>
          <p className="muted">Opens a copy with the same text. Nothing changes on the website until you publish.</p>
          <ul className="member-list">
            {files.map(p => (
              <li key={p.id}>
                <div><strong>{p.title}</strong></div>
                {p.id === "demystifying-apis-2026"
                  ? <span className="muted">Written in HTML; edit it in the code</span>
                  : <button className="button quiet" onClick={() => editFile(p)}>Edit</button>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
