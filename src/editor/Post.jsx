// One post: write, save by itself, preview, send for review, publish.
import { useEffect, useRef, useState } from "react";
import DOMPurify from "dompurify";
import Body from "./Body.jsx";
import { uploadPicture } from "./pictures.js";
import { createRenderer, describe } from "../lib/markdown.js";
import { deliverAnnouncement } from "../lib/announce.js";
import { POSTS } from "../data/posts.js";

const render = createRenderer({ safe: true });
const FIELDS = ["title", "excerpt", "tags", "author_name", "author_role", "body", "image", "image_alt"];
const TOPICS = [...new Set(POSTS.flatMap(p => p.tags))];
const SITE = "https://mldsnnepal.org";
export const STATUS = { draft: "Draft", submitted: "Waiting for review", returned: "Sent back", published: "Published" };

const toForm = row => ({ ...Object.fromEntries(FIELDS.map(k => [k, row[k]])), tags: row.tags.join(", ") });
const toRow = form => ({ ...form, tags: form.tags.split(",").map(t => t.trim()).filter(Boolean) });

export default function Post({ supabase, userId, role, id, onClose }) {
  const staff = role !== "member";
  const [post, setPost] = useState(null);
  const [live, setLive] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState("Saved");
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState("");
  const [preview, setPreview] = useState(false);
  const [bodyKey, setBodyKey] = useState(0);
  // The latest typed values and the version we last saw, for saving in the background.
  const latest = useRef(null);
  const seen = useRef(null);
  const queue = useRef(Promise.resolve(true));
  const timer = useRef(null);
  const dirty = useRef(false);

  async function load() {
    const { data, error } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
    if (error || !data) return setNote({ bad: true, text: "This post could not be opened." });
    const published = data.slug ? (await supabase.from("published_posts").select("slug, publish_at").eq("slug", data.slug).maybeSingle()).data : null;
    seen.current = data.updated_at;
    latest.current = toForm(data);
    dirty.current = false;
    setPost(data); setForm(latest.current); setLive(published); setSaving("Saved"); setBodyKey(k => k + 1);
  }
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Saves one after another, and never over someone else's change.
  function save() {
    clearTimeout(timer.current);
    queue.current = queue.current.then(async () => {
      if (!dirty.current) return true;
      dirty.current = false;
      setSaving("Saving…");
      const { data, error } = await supabase.from("posts").update(toRow(latest.current))
        .eq("id", id).eq("updated_at", seen.current).select("updated_at, status").maybeSingle();
      if (error || !data) {
        dirty.current = true;
        setSaving(error
          ? "Not saved. Check your connection; we will try again as you type."
          : "Not saved: this post was changed elsewhere. Copy your text, then reload the page.");
        return false;
      }
      seen.current = data.updated_at;
      setPost(p => ({ ...p, status: data.status }));
      setSaving("Saved");
      return true;
    }).catch(() => { dirty.current = true; setSaving("Not saved."); return false; });
    return queue.current;
  }

  useEffect(() => {
    const warn = e => { if (dirty.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); clearTimeout(timer.current); if (dirty.current) save(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!form) return note ? <p className="error" role="alert">{note.text}</p> : <p className="muted" role="status">Loading…</p>;

  const mine = post.author_id === userId;
  const locked = !staff && post.status === "submitted";
  const set = patch => {
    latest.current = { ...latest.current, ...patch };
    setForm(latest.current);
    dirty.current = true;
    setSaving("Not saved yet");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 1500);
  };
  const field = key => ({ value: form[key], readOnly: locked, onChange: e => set({ [key]: e.target.value }) });

  async function run(label, work) {
    setBusy(label); setNote(null);
    try {
      if (!(await save())) throw new Error("Save the post first.");
      const done = await work();
      await load();
      if (done) setNote({ text: done });
    } catch (error) { setNote({ bad: true, text: error.message }); }
    setBusy("");
  }
  const rpc = async (name, args) => {
    const { data, error } = await supabase.rpc(name, args);
    if (error) throw new Error(error.code === "P0001" ? `${error.message}.` : "That did not work. Reload the page and try again.");
    return data;
  };

  async function cover(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setNote({ text: "Uploading…" });
    try { set({ image: await uploadPicture(supabase, userId, file) }); setNote(null); }
    catch (error) { setNote({ bad: true, text: error.message }); }
  }

  const shown = toRow(form);
  const html = preview ? DOMPurify.sanitize(describe(render(form.body)).html, { ADD_ATTR: ["encoding"] }) : "";

  return (
    <>
      <p><button className="button quiet" onClick={async () => { if (await save()) onClose(); }}>Back to all posts</button></p>
      <p className="muted" role="status">{STATUS[post.status]}{live ? (new Date(live.publish_at) > new Date() ? ", scheduled" : ", an earlier version is live") : ""} · {saving}</p>
      {post.status === "returned" && post.note && <p className="error">Reviewer: {post.note}</p>}
      {locked && <p className="notice">This post is waiting for review. Withdraw it if you want to change something.</p>}

      <div className="form">
        <label>Title<input {...field("title")} maxLength="200" /></label>
        <label>Short summary (shown in lists, link previews and email)<textarea {...field("excerpt")} rows="3" maxLength="600" /></label>
        <label>Topics, separated by commas<input {...field("tags")} list="topics" maxLength="200" /></label>
        <datalist id="topics">{TOPICS.map(t => <option key={t} value={t} />)}</datalist>
        <label>Author name<input {...field("author_name")} maxLength="120" /></label>
        <label>Author role or study (optional)<input {...field("author_role")} maxLength="160" /></label>
        <label>Cover picture (optional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={cover} disabled={locked} /></label>
        {form.image && <>
          <img className="cover-thumb" src={form.image} alt="" />
          <label>What the cover picture shows<input {...field("image_alt")} maxLength="300" /></label>
          {!locked && <p><button type="button" className="button quiet" onClick={() => set({ image: "", image_alt: "" })}>Remove cover</button></p>}
        </>}
      </div>

      <h2>Text</h2>
      {locked || preview
        ? null
        : <Body key={bodyKey} value={form.body} onChange={body => set({ body })} supabase={supabase} userId={userId} />}
      {preview && (
        <article className="article preview-post">
          <h1>{shown.title || "(no title)"}</h1>
          <p className="lede">{shown.excerpt}</p>
          <p><strong>{shown.author_name}</strong>{shown.author_role ? `, ${shown.author_role}` : ""} · {shown.tags.join(", ")}</p>
          {shown.image && <img className="lead-image" src={shown.image} alt={shown.image_alt} />}
          <div className="article-body" dangerouslySetInnerHTML={{ __html: html }} />
        </article>
      )}

      <p className="actions">
        <button className="button quiet" onClick={() => { save(); setPreview(!preview); setBodyKey(k => k + 1); }}>{preview ? "Back to writing" : "Preview"}</button>
        {["draft", "returned"].includes(post.status) && !staff && <button className="button" disabled={!!busy}
          onClick={() => run("Sending…", async () => { await rpc("submit_post", { post: id }); return "Sent for review."; })}>Send for review</button>}
        {post.status === "submitted" && mine && !staff && <button className="button quiet" disabled={!!busy}
          onClick={() => run("Withdrawing…", async () => { await rpc("withdraw_post", { post: id }); return "It is a draft again."; })}>Withdraw</button>}
      </p>

      {staff && <Review supabase={supabase} post={post} live={live} busy={busy} run={run} rpc={rpc} setBusy={setBusy}
        seen={() => seen.current} title={form.title} excerpt={form.excerpt} />}

      {((mine && ["draft", "returned"].includes(post.status)) || staff) && !live && (
        <details>
          <summary>Delete this post</summary>
          <p><button className="button danger" disabled={!!busy} onClick={async () => {
            clearTimeout(timer.current); dirty.current = false;
            const { error } = await supabase.from("posts").delete().eq("id", id);
            error ? setNote({ bad: true, text: "Not deleted." }) : onClose();
          }}>Delete for good</button></p>
        </details>
      )}

      {busy && <p className="muted" role="status">{busy}</p>}
      {note && <p className={note.bad ? "error" : "notice"} role="status">{note.text}</p>}
    </>
  );
}

// What organisers and admins can do with a post.
function Review({ supabase, post, live, busy, run, rpc, setBusy, seen, title, excerpt }) {
  const [comment, setComment] = useState("");
  const [when, setWhen] = useState("");
  const isLive = live && new Date(live.publish_at) <= new Date();
  const [email, setEmail] = useState(!isLive);
  const published = post.status === "published";

  const publish = () => run("Publishing…", async () => {
    const at = when ? new Date(when) : null;
    if (at && at <= new Date()) throw new Error("Choose a time in the future, or leave it empty.");
    const slug = await rpc("publish_post", { post: post.id, seen: seen(), at: at?.toISOString() ?? null });
    if (at) return `Scheduled for ${at.toLocaleString()}.${email ? " Email it from Announcements once it is live." : ""}`;
    if (!email) return "Published. The website updates in a few minutes.";
    return announce(slug);
  });

  // Email only once the page can be opened.
  async function announce(slug) {
    const { data, error } = await supabase.from("announcements")
      .insert({ title: title.slice(0, 150), body: excerpt, link: `${SITE}/blog/${slug}` }).select("id").single();
    if (error) return "Published, but the email was not prepared. Send it from Announcements.";
    setBusy("Published. Waiting for the page to appear before emailing. Keep this page open…");
    for (let i = 0; i < 24; i++) {
      await new Promise(done => setTimeout(done, 10000));
      // Always the live site, because that is where the email link goes.
      const page = await fetch(`${SITE}/blog/${slug}`, { cache: "no-store" }).catch(() => null);
      if (page?.ok) {
        const n = await deliverAnnouncement(supabase, data.id, setBusy);
        return n ? `Published and emailed to ${n} ${n === 1 ? "person" : "people"}.` : "Published. No one has agreed to email yet.";
      }
    }
    return "Published, but the page has not appeared yet, so nothing was emailed. The email is saved as a draft under Announcements.";
  }

  return (
    <section className="section">
      <h2>Review</h2>
      {!published && (
        <div className="form">
          <label>Publish later (optional, your local time)<input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} disabled={isLive} /></label>
          <label className="check"><input type="checkbox" checked={email} onChange={e => setEmail(e.target.checked)} /><span>Email members who agreed to email</span></label>
          <p><button className="button" onClick={publish} disabled={!!busy}>{isLive ? "Publish the changes" : when ? "Schedule" : "Approve and publish"}</button></p>
        </div>
      )}
      {post.status === "submitted" && (
        <div className="form">
          <label>Or send it back with a comment<textarea value={comment} onChange={e => setComment(e.target.value)} rows="3" maxLength="2000" /></label>
          <p><button className="button quiet" disabled={!!busy || !comment.trim()}
            onClick={() => run("Sending back…", async () => { await rpc("return_post", { post: post.id, comment }); return "Sent back to the author."; })}>Send back</button></p>
        </div>
      )}
      {live && (
        <p><button className="button quiet" disabled={!!busy}
          onClick={() => run("Taking down…", async () => { await rpc("unpublish_post", { address: live.slug }); return "Taken off the website. It is a draft again."; })}>Take off the website</button>
          {" "}{isLive && <a href={`/blog/${live.slug}`} target="_blank" rel="noreferrer">View it</a>}</p>
      )}
    </section>
  );
}
