import { useEffect, useState } from "react";
import { MEMBERS_ON, getClient } from "./supabase.js";

// status: "loading" | "out" | "in" | "error"
export function useAccount() {
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    if (!MEMBERS_ON) return;
    let live = true;
    let subscription;

    async function load(supabase, session) {
      if (!session) return live && setState({ status: "out", supabase });
      const id = session.user.id;
      const [profile, role, consent, block] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase.from("member_roles").select("role").eq("user_id", id).maybeSingle(),
        supabase.from("email_consents").select("granted, source, created_at").eq("user_id", id).order("id"),
        // The database enforces a block; this only decides what the page shows.
        supabase.from("member_blocks").select("user_id").eq("user_id", id).maybeSingle(),
      ]);
      if (!live) return;
      if (profile.error || role.error || consent.error || !profile.data) return setState({ status: "error", supabase });
      setState({ status: "in", supabase, profile: profile.data, role: role.data?.role ?? "member", consents: consent.data, blocked: Boolean(block.data) });
    }

    getClient().then(supabase => {
      if (!live) return;
      let seen;
      // Fires once with the saved session, then on sign-in and sign-out.
      subscription = supabase.auth.onAuthStateChange((_event, session) => {
        const id = session?.user.id ?? null;
        if (id === seen) return; // a refreshed token must not wipe a half-edited form
        seen = id;
        window.dispatchEvent(new Event("mldsn-auth")); // the header button
        // Supabase asks that we do not call it from inside this callback.
        setTimeout(() => load(supabase, session).catch(() => live && setState({ status: "error", supabase })), 0);
      }).data.subscription;
    }).catch(() => live && setState({ status: "error" }));

    return () => { live = false; subscription?.unsubscribe(); };
  }, []);

  return state;
}

export function saveFile(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
