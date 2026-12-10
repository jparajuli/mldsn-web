// Calls to the sending service, used by the announcement page and when publishing a post.
export async function callAnnounce(supabase, action, announcement, extra) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/announce", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
    body: JSON.stringify({ action, id: announcement, ...extra }),
  });
  const answer = await res.json().catch(() => null);
  if (!res.ok || !answer) throw new Error(answer?.error || "The server did not answer. Check the announcement history before trying again.");
  return answer;
}

// Sends in short turns until the whole list is done. Returns the number of people.
export async function deliverAnnouncement(supabase, announcement, progress) {
  for (;;) {
    const answer = await callAnnounce(supabase, "send", announcement);
    if (answer.done) return answer.recipients;
    progress?.(`Preparing the list, ${answer.remaining} steps left. Keep this page open…`);
  }
}
