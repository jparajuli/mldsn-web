import { useEffect, useState } from "react";
import { MEMBERS_ON, getClient } from "../lib/supabase.js";
import { paragraphs } from "../lib/email.js";

export default function Announcements() {
  const [items, setItems] = useState(MEMBERS_ON ? null : []);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!MEMBERS_ON) return;
    let live = true;
    getClient()
      .then(supabase => supabase.from("announcements").select("id, title, body, link, published_at")
        .not("published_at", "is", null).order("published_at", { ascending: false }).limit(50))
      .then(({ data, error }) => { if (live) error ? setFailed(true) : setItems(data); })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, []);

  return (
    <div className="wrap page">
      <div className="prose">
        <h1>Announcements</h1>
        {failed && <p className="error" role="alert">Could not load announcements. Reload the page to try again.</p>}
        {!failed && !items && <p className="muted" role="status">Loading…</p>}
        {items && !items.length && <p>There are no announcements yet.</p>}
        {items?.map(a => (
          <article className="announcement" key={a.id}>
            <h2>{a.title}</h2>
            <p className="muted">{new Date(a.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
            {paragraphs(a.body).map((p, i) => <p className="keep-lines" key={i}>{p}</p>)}
            {a.link && <p><a href={a.link}>Read more</a></p>}
          </article>
        ))}
      </div>
    </div>
  );
}
