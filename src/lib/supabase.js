// The members' area. Both values are public by design (they are sent to every
// browser); what a person may read or change is decided by the database rules in
// supabase/migrations. Never put a "secret" or "service_role" key here.
const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const MEMBERS_ON = Boolean(URL && KEY);
// Sign-in links by email need our own mail sender (Resend), set up in a later stage.
export const EMAIL_SIGNIN_ON = import.meta.env.VITE_EMAIL_SIGNIN === "on";

let client;
// Loaded only when someone opens an account page, so public pages stay light.
export function getClient() {
  client ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(URL, KEY));
  return client;
}
