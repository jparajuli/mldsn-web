import { useEffect, useState } from "react";
import { MEMBERS_ON } from "../lib/supabase.js";
import { useAccount, saveFile } from "../lib/useAccount.js";
import { toCsv } from "../lib/csv.js";

const ROLES = ["member", "organiser", "admin"];

export default function Members() {
  const account = useAccount();
  let body;
  if (!MEMBERS_ON) body = <p className="lede">Member accounts are not switched on yet.</p>;
  else if (account.status === "loading") body = <p className="muted" role="status">Loading…</p>;
  else if (account.status !== "in") body = <p className="lede"><a href="/account">Sign in</a> as an admin to see this page.</p>;
  // Hiding the page is a courtesy; the database itself refuses everyone but admins.
  else if (account.role !== "admin") body = <p className="lede">Only admins can see this page.</p>;
  else body = <List supabase={account.supabase} />;
  return (
    <div className="wrap page">
      <h1>Members</h1>
      {body}
    </div>
  );
}

// The database returns at most 1,000 rows at a time.
async function all(supabase, table, columns, order) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select(columns).order(order).range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

function List({ supabase }) {
  const [members, setMembers] = useState(null);
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState({});
  const [note, setNote] = useState(null);
  const [asking, setAsking] = useState(null); // { id, action } awaiting confirmation
  const [me, setMe] = useState(null);

  useEffect(() => {
    let live = true;
    Promise.all([
      all(supabase, "profiles", "*", "created_at"),
      all(supabase, "member_roles", "user_id, role", "user_id"),
      all(supabase, "email_consents", "user_id, granted", "id"),
      all(supabase, "member_blocks", "user_id", "user_id"),
      all(supabase, "post_writers", "user_id", "user_id"),
      supabase.auth.getUser(),
    ]).then(([profiles, roles, consents, blocks, writers, { data }]) => {
      const writes = new Set(writers.map(w => w.user_id));
      const blocked = new Set(blocks.map(b => b.user_id));
      if (live) setMe(data.user?.id ?? null);
      const role = new Map(roles.map(r => [r.user_id, r.role]));
      const consent = new Map(consents.map(c => [c.user_id, c.granted])); // later rows win
      if (live) setMembers(profiles.map(p => ({ ...p, role: role.get(p.id) ?? "member", email_ok: consent.get(p.id) ?? false, blocked: blocked.has(p.id), writes: writes.has(p.id) })));
    }).catch(() => live && setNote({ bad: true, text: "Could not load members. Reload the page to try again." }));
    return () => { live = false; };
  }, [supabase]);

  if (!members) return note ? <p className="error" role="alert">{note.text}</p> : <p className="muted" role="status">Loading…</p>;

  const q = search.trim().toLowerCase();
  const shown = members.filter(m => !q || [m.full_name, m.email, m.organisation].join(" ").toLowerCase().includes(q));

  async function saveRole(m) {
    const role = chosen[m.id];
    const { error } = await supabase.rpc("set_role", { target: m.id, new_role: role });
    if (error) {
      return setNote({ bad: true, text: /at least one admin/i.test(error.message) ? "There must always be at least one admin." : "The role was not changed." });
    }
    setMembers(members.map(x => (x.id === m.id ? { ...x, role } : x)));
    setChosen(({ [m.id]: _done, ...rest }) => rest);
    setNote({ text: `${m.full_name || m.email} is now ${role}.` });
    // If you just demoted yourself, this page is no longer yours.
    const { data } = await supabase.auth.getUser();
    if (data.user?.id === m.id && role !== "admin") window.location.assign("/account");
  }

  async function confirmed() {
    const { m, action } = asking;
    setAsking(null);
    const { error } = action === "remove"
      ? await supabase.rpc("remove_member", { target: m.id })
      : await supabase.rpc("set_blocked", { target: m.id, blocked: action === "block" });
    if (error) return setNote({ bad: true, text: "That did not work. Reload the page and try again." });
    setMembers(action === "remove"
      ? members.filter(x => x.id !== m.id)
      : members.map(x => (x.id === m.id ? { ...x, blocked: action === "block", role: action === "block" ? "member" : x.role } : x)));
    setChosen(({ [m.id]: _done, ...rest }) => rest);
    const name = m.full_name || m.email;
    setNote({ text: { block: `${name} is blocked.`, unblock: `${name} is unblocked.`, remove: `${name} was removed.` }[action] });
  }

  async function setWriter(m, allowed) {
    const { error } = await supabase.rpc("set_writer", { target: m.id, allowed });
    if (error) return setNote({ bad: true, text: "That was not saved. Please try again." });
    setMembers(list => list.map(x => (x.id === m.id ? { ...x, writes: allowed } : x)));
    setNote({ text: `${m.full_name || m.email} ${allowed ? "can now write posts" : "can no longer write posts"}.` });
  }

  async function exportCsv() {
    const { error } = await supabase.rpc("log_member_export", { row_count: members.length });
    if (error) return setNote({ bad: true, text: "Export failed. Please try again." });
    saveFile("mldsn-members.csv", "text/csv;charset=utf-8", "﻿" + toCsv([
      ["Name", "Email", "Phone", "Organisation", "Role or study", "Profile link", "Interests", "Site role", "Agreed to email", "Blocked", "Joined"],
      ...members.map(m => [m.full_name, m.email, m.phone, m.organisation, m.job_title, m.profile_url,
        m.interests.join("; "), m.role, m.email_ok ? "yes" : "no", m.blocked ? "yes" : "no", m.created_at.slice(0, 10)]),
    ]));
  }

  return (
    <>
      <p className="lede">{members.length} {members.length === 1 ? "account" : "accounts"}. Exports are recorded. Keep exported files private.</p>
      <p className="actions"><button className="button" onClick={exportCsv}>Export to CSV</button></p>
      <label className="search">Search
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} />
      </label>
      {note && <p className={note.bad ? "error" : "notice"} role="status">{note.text}</p>}
      <ul className="member-list">
        {shown.map(m => (
          <li key={m.id}>
            <div>
              <strong>{m.full_name || "(no name)"}</strong>
              <div className="muted">{m.email}{m.organisation && ` · ${m.organisation}`}</div>
              <div className="muted">{m.blocked ? <strong>Blocked</strong> : m.email_ok ? "Agreed to email" : "No email"}</div>
              {!m.blocked && (m.role === "member" ? (
                <label className="writer"><input type="checkbox" checked={m.writes} onChange={e => setWriter(m, e.target.checked)} /> Can write posts</label>
              ) : <div className="muted">Can write posts</div>)}
            </div>
            <div className="role-pick">
              {!m.blocked && <select aria-label={`Role for ${m.full_name || m.email}`} value={chosen[m.id] ?? m.role}
                onChange={e => setChosen({ ...chosen, [m.id]: e.target.value })}>
                {ROLES.map(r => <option key={r}>{r}</option>)}
              </select>}
              {chosen[m.id] && chosen[m.id] !== m.role && <button className="button" onClick={() => saveRole(m)}>Save</button>}
              {m.id !== me && <>
                <button className="button quiet" onClick={() => setAsking({ m, action: m.blocked ? "unblock" : "block" })}>{m.blocked ? "Unblock" : "Block"}</button>
                <button className="button quiet" onClick={() => setAsking({ m, action: "remove" })}>Remove</button>
              </>}
            </div>
            {asking?.m.id === m.id && (
              <div className="confirm">
                <p>{{
                  block: "Block this person? They lose any organiser or admin role, get no email, and can only download or delete their data.",
                  unblock: "Unblock this person? They return as a member.",
                  remove: "Remove this account and its details for good? They could sign up again; use Block to keep someone out.",
                }[asking.action]}</p>
                <p className="actions">
                  <button className="button danger" onClick={confirmed}>Yes, {asking.action}</button>
                  <button className="button quiet" onClick={() => setAsking(null)}>Cancel</button>
                </p>
              </div>
            )}
          </li>
        ))}
      </ul>
      {!shown.length && <p className="muted">No one matches.</p>}
    </>
  );
}
