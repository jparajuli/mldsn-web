import { useEffect, useState } from "react";
import { MEMBERS_ON } from "../lib/supabase.js";
import { useAccount } from "../lib/useAccount.js";
import { EMAIL } from "../links.js";

export default function Write() {
  const account = useAccount();
  const [allowed, setAllowed] = useState(null);
  const [Desk, setDesk] = useState(null);

  useEffect(() => {
    if (account.status !== "in") return;
    let live = true;
    // The database decides; this only chooses what to show.
    account.supabase.rpc("can_write").then(({ data }) => live && setAllowed(Boolean(data)));
    return () => { live = false; };
  }, [account.status, account.supabase]);

  // The editor is only downloaded by people who write.
  useEffect(() => {
    if (allowed) import("../editor/Desk.jsx").then(m => setDesk(() => m.default));
  }, [allowed]);

  let body;
  if (!MEMBERS_ON) body = <p className="lede">Member accounts are not switched on yet.</p>;
  else if (account.status === "out") body = <p className="lede"><a href="/account">Sign in</a> to write.</p>;
  else if (account.status === "error") body = <p className="error" role="alert">We could not load your account. Reload the page.</p>;
  else if (allowed === false) body = <p className="lede">Writing is open to members an admin has chosen. To write for us, send your idea to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>;
  else if (!Desk) body = <p className="muted" role="status">Loading…</p>;
  else body = <Desk supabase={account.supabase} profile={account.profile} role={account.role} />;

  return (
    <div className="wrap page">
      <h1>Write</h1>
      {body}
    </div>
  );
}
