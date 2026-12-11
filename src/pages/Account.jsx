import { useEffect, useState } from "react";
import { MEMBERS_ON, EMAIL_SIGNIN_ON, SIGNIN_PROVIDERS } from "../lib/supabase.js";
import { useAccount, saveFile } from "../lib/useAccount.js";
import { INTERESTS } from "../data/interests.js";
import { EMAIL } from "../links.js";

export default function Account() {
  const account = useAccount();
  const [welcomed, setWelcomed] = useState(null); // what the welcome step saved
  const shell = (title, body) => (
    <div className="wrap page">
      <h1>{title}</h1>
      {body}
    </div>
  );

  if (!MEMBERS_ON) {
    return shell("Your account", <p className="lede">Member accounts are not switched on yet. To join, write to {EMAIL}.</p>);
  }
  if (account.status === "loading") return shell("Your account", <p className="muted" role="status">Loading…</p>);
  if (account.status === "error") {
    return shell("Your account", <>
      <p className="error" role="alert">We could not load your account. Reload the page to try again, or write to {EMAIL}.</p>
      {account.supabase && <button className="button" onClick={() => account.supabase.auth.signOut()}>Sign out</button>}
    </>);
  }
  if (account.status === "out") return shell("Join or sign in", <SignIn supabase={account.supabase} />);
  if (!welcomed && isNew(account)) return shell("Welcome to MLDSN Nepal", <Welcome account={account} onDone={setWelcomed} />);
  return shell("Your account", <SignedIn account={{ ...account, ...welcomed }} />);
}

// Nothing filled in and no email choice yet: this person has just joined.
const isNew = ({ profile, consents, blocked }) =>
  !blocked && !consents.length && !profile.interests.length &&
  !profile.phone && !profile.organisation && !profile.job_title && !profile.profile_url;

function Welcome({ account, onDone }) {
  const { supabase, profile } = account;
  const [name, setName] = useState(profile.full_name);
  const [interests, setInterests] = useState([]);
  const [email, setEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function finish(e) {
    e.preventDefault();
    setBusy(true); setFailed(false);
    const details = { full_name: name.trim(), interests };
    let { error } = await supabase.from("profiles").update(details).eq("id", profile.id);
    // Saved even when unticked, so this step is shown only once.
    if (!error) ({ error } = await supabase.rpc("set_email_consent", { granted: email }));
    setBusy(false);
    if (error) return setFailed(true);
    onDone({ profile: { ...profile, ...details }, consents: [{ granted: email, source: "account page", created_at: new Date().toISOString() }] });
  }

  return (
    <form className="form" onSubmit={finish}>
      <p>You are signed in as {profile.email}. One short step and you are done.</p>
      <label>Your name<input value={name} onChange={e => setName(e.target.value)} required pattern=".*\S.*" maxLength="120" autoComplete="name" /></label>
      <fieldset>
        <legend>Interests (optional)</legend>
        <div className="fields">
          {INTERESTS.map(i => (
            <label className="check" key={i}>
              <input type="checkbox" checked={interests.includes(i)} onChange={() => setInterests(list => list.includes(i) ? list.filter(x => x !== i) : [...list, i])} />
              <span>{i}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={email} onChange={e => setEmail(e.target.checked)} />
        <span>Email me about MLDSN events</span>
      </label>
      <button className="button" type="submit" disabled={busy}>{busy ? "Saving…" : "Continue"}</button>
      {failed && <p className="error" role="alert">Not saved. Please try again.</p>}
    </form>
  );
}

function SignIn({ supabase }) {
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);
  const redirect = () => `${window.location.origin}/account`;

  // A provider that refuses sends people back here with the reason in the address.
  useEffect(() => {
    if (/[?#&]error(_code|_description)?=/.test(window.location.href)) {
      setNote({ bad: true, text: "Sign-in did not finish. Please try again, or choose another way. Your account there needs a confirmed email address." });
    }
  }, []);

  async function signIn({ id, name }) {
    setNote(null);
    const { error } = await supabase.auth.signInWithOAuth({ provider: id, options: { redirectTo: redirect() } });
    if (error) setNote({ bad: true, text: `${name} sign-in did not start. Please try again.` });
  }

  async function emailLink(e) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get("email");
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect() } });
    setBusy(false);
    setNote(error
      ? { bad: true, text: "We could not send the link. Please wait a little and try again, or choose another way to sign in." }
      : { text: `Check ${email} for a sign-in link.` });
  }

  return (
    <div className="prose">
      <p>Membership is free. Join to hear about workshops, research projects and events.</p>
      <p>The first time you sign in, we create your member account. See <a href="/privacy">what we store</a> and our <a href="/code-of-conduct">code of conduct</a>.</p>
      <p className="actions">
        {SIGNIN_PROVIDERS.map(p => <button key={p.id} type="button" className="button" onClick={() => signIn(p)}>Continue with {p.name}</button>)}
      </p>
      {EMAIL_SIGNIN_ON && (
        <form className="form" onSubmit={emailLink}>
          <label>Or get a link by email
            <input type="email" name="email" required autoComplete="email" />
          </label>
          <p><button className="button" type="submit" disabled={busy}>{busy ? "Sending…" : "Email me a link"}</button></p>
        </form>
      )}
      {note && <p className={note.bad ? "error" : "notice"} role="status">{note.text}</p>}
    </div>
  );
}

function SignedIn({ account }) {
  const { supabase, profile, role, blocked } = account;
  const [form, setForm] = useState(profile);
  const [consents, setConsents] = useState(account.consents);
  const [saved, setSaved] = useState(null);
  const [mailNote, setMailNote] = useState(null);
  const [pending, setPending] = useState(null); // the choice being saved
  const [writer, setWriter] = useState(false);
  useEffect(() => {
    let live = true;
    supabase.rpc("can_write").then(({ data }) => live && setWriter(Boolean(data)));
    return () => { live = false; };
  }, [supabase]);
  const wantsEmail = pending ?? consents.at(-1)?.granted ?? false;

  const field = key => ({
    value: form[key],
    onChange: e => { setForm({ ...form, [key]: e.target.value }); setSaved(null); },
  });
  const toggle = interest => {
    const has = form.interests.includes(interest);
    setForm({ ...form, interests: has ? form.interests.filter(i => i !== interest) : [...form.interests, interest] });
    setSaved(null);
  };

  async function save(e) {
    e.preventDefault();
    const { full_name, phone, organisation, job_title, profile_url, interests } = form;
    const { error } = await supabase.from("profiles")
      .update({ full_name, phone, organisation, job_title, profile_url, interests })
      .eq("id", profile.id);
    setSaved(error ? { bad: true, text: "Not saved. Please try again." } : { text: "Saved." });
  }

  async function setEmail(granted) {
    setMailNote(null);
    setPending(granted); // tick at once; a slow connection should not look broken
    const { error } = await supabase.rpc("set_email_consent", { granted });
    setPending(null);
    if (error) return setMailNote({ bad: true, text: "Your choice was not saved. Please try again." });
    setConsents(list => [...list, { granted, source: "account page", created_at: new Date().toISOString() }]);
    setMailNote({ text: "Saved." });
  }

  async function download() {
    const { data: posts } = await supabase.from("posts").select("title, excerpt, tags, body, status, created_at").eq("author_id", profile.id);
    await supabase.rpc("claim_my_registrations");
    const { data: registrations } = await supabase.from("registrations").select("event_id, name, email, mode, status, question, created_at, events(title)").eq("user_id", profile.id);
    const certificates = await Promise.all((registrations ?? []).map(r => supabase.rpc("my_certificate", { event: r.event_id }).then(({ data }) => data && `${window.location.origin}/certificate/${data}`)));
    saveFile("my-mldsn-data.json", "application/json",
      JSON.stringify({ profile: { ...profile, ...form }, role, emailChoices: consents, posts: posts ?? [], eventRegistrations: registrations ?? [], certificates: certificates.filter(Boolean) }, null, 2));
  }

  return (
    <>
      <p className="lede">Signed in as {profile.email}. Your role: {role}.</p>
      {(role !== "member" || writer) && (
        <p className="actions">
          <a href="/write">Write a post</a>
          {role !== "member" && <a href="/admin/events">Run events</a>}
          {role !== "member" && <a href="/admin/announcements">Send an announcement</a>}
          {role === "admin" && <a href="/admin/members">Manage members</a>}
        </p>
      )}

      {blocked ? (
        <p className="error">An admin has blocked this account. You can still download or delete your data below. If you think this is a mistake, write to {EMAIL}.</p>
      ) : <>
      <form className="form" onSubmit={save}>
        <fieldset>
          <legend>Your details</legend>
          <div className="fields">
            <label>Full name<input {...field("full_name")} maxLength="120" autoComplete="name" /></label>
            <label>Phone<input {...field("phone")} maxLength="40" type="tel" autoComplete="tel" /></label>
            <label>Organisation<input {...field("organisation")} maxLength="160" autoComplete="organization" /></label>
            <label>Role or study<input {...field("job_title")} maxLength="120" /></label>
            <label>Profile link<input {...field("profile_url")} maxLength="300" type="url" pattern="https?://.+" placeholder="https://" /></label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Interests</legend>
          <div className="fields">
            {INTERESTS.map(i => (
              <label className="check" key={i}>
                <input type="checkbox" checked={form.interests.includes(i)} onChange={() => toggle(i)} />
                <span>{i}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="button" type="submit">Save details</button>
        {saved && <p className={saved.bad ? "error" : "notice"} role="status">{saved.text}</p>}
      </form>

      <section className="section">
        <h2>Email</h2>
        <div className="form">
          <label className="check">
            <input type="checkbox" checked={wantsEmail} disabled={pending !== null} onChange={e => setEmail(e.target.checked)} />
            <span>Email me about MLDSN events</span>
          </label>
        </div>
        {mailNote && <p className={mailNote.bad ? "error" : "notice"} role="status">{mailNote.text}</p>}
      </section>
      </>}

      <MyEvents supabase={supabase} id={profile.id} />

      <section className="section">
        <h2>Your data</h2>
        <p className="actions">
          <button className="button" onClick={download}>Download my data</button>
          <button className="button quiet" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </p>
        <DeleteAccount supabase={supabase} />
      </section>
    </>
  );
}

function MyEvents({ supabase, id }) {
  const [list, setList] = useState([]);
  useEffect(() => {
    let live = true;
    supabase.rpc("claim_my_registrations")
      .then(() => supabase.from("registrations").select("status, events(slug, title)").eq("user_id", id).in("status", ["confirmed", "waiting"]))
      .then(({ data }) => live && setList((data ?? []).filter(r => r.events)));
    return () => { live = false; };
  }, [supabase, id]);
  if (!list.length) return null;
  return (
    <section className="section">
      <h2>Your events</h2>
      <ul className="member-list">
        {list.map(r => <li key={r.events.slug}><a href={`/events/${r.events.slug}`}>{r.events.title}</a><span className="muted">{r.status === "waiting" ? "waiting list" : "registered"}</span></li>)}
      </ul>
    </section>
  );
}

function DeleteAccount({ supabase }) {
  const [typed, setTyped] = useState("");
  const [error, setError] = useState(null);

  async function remove(e) {
    e.preventDefault();
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      return setError(/only admin/i.test(error.message)
        ? "You are the only admin. Make someone else an admin first."
        : "Your account was not deleted. Please try again.");
    }
    await supabase.auth.signOut({ scope: "local" });
  }

  return (
    <details>
      <summary>Delete my account</summary>
      <form className="form" onSubmit={remove}>
        <p>This removes your account and details for good. If you also used the Join form, write to {EMAIL} to remove that entry.</p>
        <label>Type delete to confirm<input value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" /></label>
        <p><button className="button danger" type="submit" disabled={typed.trim().toLowerCase() !== "delete"}>Delete my account</button></p>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </details>
  );
}
