import { useEffect, useRef, useState } from "react";
import { MEMBERS_ON } from "../lib/supabase.js";
import { saveFile } from "../lib/useAccount.js";
import { calendarFile } from "../lib/calendar.js";
import { isOver, endOf } from "../lib/eventTime.js";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY; // public by design

async function server(body) {
  const res = await fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error || "That did not work. Please try again.");
  return data;
}

const joinOpen = sessions => sessions.some(s => Date.now() >= new Date(s.starts_at) - 15 * 60000 && Date.now() < endOf(s));

export default function Registration({ event, account }) {
  const [guest, setGuest] = useState(null); // the personal link from an email
  const [here, setHere] = useState(false); // "finished" depends on the clock, so decide in the browser
  useEffect(() => { setHere(true); }, []);
  useEffect(() => {
    const read = () => setGuest(/^#guest=([\w.-]+)$/.exec(window.location.hash)?.[1] ?? null);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  let body;
  if (guest) body = <Guest event={event} token={guest} />;
  else if (event.status === "cancelled") return null;
  else if (!here) body = <p className="muted">Loading…</p>;
  else if (event.status === "draft") body = <p>Registration opens when the event is published.</p>;
  else if (!event.sessions.length) body = <p>Registration opens when the date is announced.</p>;
  else if (isOver(event.sessions)) body = account.status === "in" && !account.blocked
    ? <MyCertificate event={event} account={account} />
    : <p>This event has finished. Members: <a href="/account">sign in</a> to get your certificate. Guests: open the link in our email.</p>;
  else if (!MEMBERS_ON || account.status === "error") body = <p>Registration is not available right now. Reload the page to try again.</p>;
  else if (account.status === "loading") body = <p className="muted" role="status">Loading…</p>;
  else if (account.status === "in") body = account.blocked ? <p className="error">This account is blocked.</p> : <Member event={event} account={account} />;
  else body = <NewGuest event={event} supabase={account.supabase} />;

  return (
    <section className="section" id="register">
      <h2>{guest ? "Your registration" : here && isOver(event.sessions) ? "Your certificate" : "Register"}</h2>
      {body}
    </section>
  );
}

const NO_CERTIFICATE = "No certificate is ready for you. It needs a registration and recorded attendance, and the organisers may still be preparing it.";

function MyCertificate({ event, account }) {
  const [code, setCode] = useState(undefined);
  useEffect(() => {
    let live = true;
    account.supabase.rpc("claim_my_registrations")
      .then(() => account.supabase.rpc("my_certificate", { event: event.id }))
      .then(({ data }) => live && setCode(data ?? null));
    return () => { live = false; };
  }, [event.id]);
  if (code === undefined) return <p className="muted" role="status">Loading…</p>;
  if (!code) return <p>{NO_CERTIFICATE}</p>;
  return <p><a className="button" href={`/certificate/${code}`}>View, download or share my certificate</a></p>;
}

function Seats({ event, supabase }) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    let live = true;
    supabase.rpc("seats_left", { event: event.id }).then(({ data }) => live && setLeft(data?.[0] ?? null));
    return () => { live = false; };
  }, [event.id, supabase]);
  if (!left) return null;
  const words = n => (n === 0 ? "full, waiting list open" : `${n} ${n === 1 ? "seat" : "seats"} left`);
  return <p className="muted">Online: {words(left.online)}{event.room_seats > 0 && `. In the room: ${words(left.room)}`}.</p>;
}

function Choices({ event }) {
  return <>
    {event.room_seats > 0 && (
      <label>How will you take part?
        <select name="mode" defaultValue="online">
          <option value="online">Online</option>
          <option value="room">In the room</option>
        </select>
      </label>
    )}
    <label>A question for the speaker (optional)
      <textarea name="question" rows="3" maxLength="500" />
    </label>
  </>;
}

function Calendar({ event }) {
  return (
    <button type="button" className="button quiet" onClick={() => saveFile(`${event.slug}.ics`, "text/calendar", calendarFile(event, `${window.location.origin}/events/${event.slug}`))}>
      Add to calendar
    </button>
  );
}

function Member({ event, account }) {
  const { supabase, profile } = account;
  const [mine, setMine] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [link, setLink] = useState(null);

  async function load() {
    const { data, error } = await supabase.from("registrations").select("status, mode").eq("event_id", event.id).eq("user_id", profile.id).maybeSingle();
    if (error) return setNote("We could not load your registration. Reload the page.");
    setMine(data);
  }
  useEffect(() => {
    supabase.rpc("claim_my_registrations").then(load);
  }, [event.id]);

  // Ask for the link while the page is open, so the button appears on time.
  useEffect(() => {
    if (mine?.status !== "confirmed") return;
    let live = true;
    const ask = () => joinOpen(event.sessions) && supabase.rpc("meeting_link", { event: event.id }).then(({ data }) => live && setLink(data));
    ask();
    const timer = setInterval(ask, 60000);
    return () => { live = false; clearInterval(timer); };
  }, [mine?.status, event.id]);

  async function act(name, args) {
    setBusy(true); setNote(null);
    const { error } = await supabase.rpc(name, args);
    setBusy(false);
    if (error) return setNote(error.code === "P0001" ? `${error.message}.` : "That did not work. Please try again.");
    server({ action: "process" }).catch(() => {}); // send the email now; the schedule covers failures
    await load();
  }

  function register(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    act("register_me", { event: event.id, how: form.get("mode") || "online", ask: form.get("question") });
  }

  if (mine === undefined) return <p className="muted" role="status">{note || "Loading…"}</p>;
  const has = mine?.status === "confirmed" || mine?.status === "waiting";
  return (
    <>
      {has ? (
        <>
          <p className="notice" role="status">{mine.status === "confirmed"
            ? `You have a place (${mine.mode === "room" ? "in the room" : "online"}). We email the confirmation to ${profile.email}.`
            : "You are on the waiting list. We will email you if a seat opens."}</p>
          <p className="actions">
            {link && <a className="button" href={link} target="_blank" rel="noreferrer" onClick={() => supabase.rpc("i_joined", { event: event.id }).then(() => {})}>Join now</a>}
            {mine.status === "confirmed" && <Calendar event={event} />}
            <button type="button" className="button quiet" disabled={busy} onClick={() => act("cancel_my_registration", { event: event.id })}>
              {mine.status === "confirmed" ? "Cancel my place" : "Leave the waiting list"}
            </button>
          </p>
          {mine.status === "confirmed" && !link && <p className="muted">The join button appears here 15 minutes before the start.</p>}
        </>
      ) : (
        <form className="form" onSubmit={register}>
          <Seats event={event} supabase={supabase} />
          <Choices event={event} />
          <p className="muted">Registering as {profile.email}. We email you about this event. The hosts see your name, email and question.</p>
          <button className="button" type="submit" disabled={busy}>{busy ? "Registering…" : "Register"}</button>
        </form>
      )}
      {note && <p className="error" role="alert">{note}</p>}
    </>
  );
}

// Cloudflare's check that a person, not a program, is filling in the form.
function useCheck() {
  const box = useRef(null);
  const widget = useRef(null);
  const [token, setToken] = useState("");
  useEffect(() => {
    if (!SITE_KEY) return;
    let live = true;
    const draw = () => {
      if (!live || !box.current || widget.current !== null) return;
      widget.current = window.turnstile.render(box.current, { sitekey: SITE_KEY, callback: setToken, "expired-callback": () => setToken("") });
    };
    if (window.turnstile) draw();
    else {
      let script = document.getElementById("turnstile");
      if (!script) {
        script = Object.assign(document.createElement("script"), { id: "turnstile", src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", async: true });
        document.head.append(script);
      }
      script.addEventListener("load", draw);
    }
    return () => { live = false; if (widget.current !== null) window.turnstile?.remove(widget.current); widget.current = null; };
  }, []);
  const reset = () => { setToken(""); if (widget.current !== null) window.turnstile?.reset(widget.current); };
  return { box, token, reset };
}

function NewGuest({ event, supabase }) {
  const check = useCheck();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [sentTo, setSentTo] = useState(null);

  async function register(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!check.token) return setNote("Please wait for the check below the form to finish.");
    setBusy(true); setNote(null);
    try {
      await server({ action: "guest_register", event: event.id, name: form.get("name"), email: form.get("email"), mode: form.get("mode") || "online", question: form.get("question"), check: check.token });
      setSentTo(form.get("email"));
    } catch (error) {
      setNote(error.message);
      check.reset();
    }
    setBusy(false);
  }

  const member = <p>Members: <a href="/account">sign in</a>, then come back to this page.</p>;
  if (!SITE_KEY) return <>{member}<p className="muted">Registration without an account is not open yet.</p></>;
  if (sentTo) return <p className="notice" role="status">Check {sentTo} and press the button in our email. Your seat is held only after you confirm.</p>;
  return (
    <>
      {member}
      <form className="form" onSubmit={register}>
        <p><strong>No account?</strong> Register with your email.</p>
        <Seats event={event} supabase={supabase} />
        <label>Your name<input name="name" required maxLength="120" autoComplete="name" /></label>
        <label>Email<input name="email" type="email" required maxLength="200" autoComplete="email" /></label>
        <Choices event={event} />
        <p className="muted">We use these only for this event and delete them 12 months after it. See <a href="/privacy">privacy</a> and our <a href="/code-of-conduct">code of conduct</a>.</p>
        <div ref={check.box} className="check-box" />
        <button className="button" type="submit" disabled={busy}>{busy ? "Sending…" : "Email me a confirmation link"}</button>
        {note && <p className="error" role="alert">{note}</p>}
      </form>
    </>
  );
}

// What a guest sees after opening the personal link from an email.
function Guest({ event, token }) {
  const [view, setView] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);

  async function act(op) {
    setBusy(true); setNote(null);
    try { setView(await server({ action: "guest", token, op })); } catch (error) { setNote(error.message); }
    setBusy(false);
  }
  // Opening the link only looks. Confirming takes a press, because mail scanners open links.
  useEffect(() => {
    act(isOver(event.sessions) ? "certificate" : "view");
    const timer = setInterval(() => joinOpen(event.sessions) && act("view"), 60000);
    return () => clearInterval(timer);
  }, [token]);

  if (!view) return <p className={note ? "error" : "muted"} role="status">{note || "Loading…"}</p>;
  if (view.slug !== event.slug) return <p className="error">This link belongs to another event.</p>;
  const words = {
    pending: `${view.name}, press the button to confirm your place.`,
    confirmed: `${view.name}, you have a place (${view.mode === "room" ? "in the room" : "online"}).`,
    waiting: `${view.name}, all seats are taken. You are on the waiting list and we will email you if one opens.`,
    cancelled: "This registration is cancelled.",
  };
  return (
    <>
      <p className="notice" role="status">{view.event_status === "cancelled" ? "This event has been cancelled." : words[view.status]}</p>
      {view.event_status === "published" && !isOver(event.sessions) && (
        <p className="actions">
          {view.status === "pending" && <button type="button" className="button" disabled={busy} onClick={() => act("confirm")}>Confirm my place</button>}
          {view.link && <a className="button" href={view.link} target="_blank" rel="noreferrer" onClick={() => server({ action: "guest", token, op: "joined" }).catch(() => {})}>Join now</a>}
          {view.status === "confirmed" && <Calendar event={event} />}
          {view.status !== "cancelled" && <button type="button" className="button quiet" disabled={busy} onClick={() => act("cancel")}>Cancel</button>}
        </p>
      )}
      {view.certificate && <p><a className="button" href={`/certificate/${view.certificate}`}>View, download or share my certificate</a></p>}
      {view.status === "confirmed" && isOver(event.sessions) && !view.certificate && <p>{NO_CERTIFICATE}</p>}
      {view.status === "confirmed" && !isOver(event.sessions) && !view.link && <p className="muted">The join button appears here 15 minutes before the start. Keep our email to come back.</p>}
      {note && <p className="error" role="alert">{note}</p>}
    </>
  );
}
