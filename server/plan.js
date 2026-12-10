// Works out what must change at the mailing service before an announcement is sent.
// Pure: no network, so it can be tested.
//   everyone   people who may be emailed (agreed, not blocked)
//   recipients the part of `everyone` chosen for this announcement
//   records    what we last told the service (our mail_contacts table)
//   contacts   what the service holds now
//   segment    addresses currently in the sending segment
export function plan({ everyone, recipients, records, contacts, segment }) {
  const lower = s => s.toLowerCase();
  const allowed = new Map(everyone.map(p => [lower(p.email), p]));
  const record = new Map(records.map(r => [lower(r.email), r]));
  const contact = new Map(contacts.map(c => [lower(c.email), c]));
  const inSegment = new Set(segment.map(lower));
  const ops = [];
  const gone = new Set();

  // Deleted, blocked, withdrawn or changed address: take them off the service.
  for (const email of record.keys()) {
    if (!allowed.has(email)) { ops.push({ do: "forget", email, exists: contact.has(email) }); gone.add(email); }
  }
  // Clicked "unsubscribe" in an email, unless they have agreed again since.
  for (const [email, person] of allowed) {
    if (!contact.get(email)?.unsubscribed) continue;
    const told = record.get(email);
    if (told && Number(person.consent_id) > Number(told.consent_id)) {
      ops.push({ do: "resubscribe", email, person });
    } else {
      ops.push({ do: "unsubscribed", email, person });
      gone.add(email);
    }
  }
  const chosen = new Set();
  for (const person of recipients) {
    const email = lower(person.email);
    if (gone.has(email)) continue;
    chosen.add(email);
    const told = record.get(email);
    if (!contact.has(email)) ops.push({ do: "create", email, person });
    else {
      if (!inSegment.has(email)) ops.push({ do: "add", email, person });
      else if (!told || Number(told.consent_id) !== Number(person.consent_id)) ops.push({ do: "note", email, person });
    }
  }
  for (const email of inSegment) {
    if (!chosen.has(email) && !gone.has(email)) ops.push({ do: "drop", email });
  }

  const forgotten = ops.filter(o => o.do === "forget" && o.exists).length + ops.filter(o => o.do === "unsubscribed").length;
  const contactsAfter = contacts.length - forgotten + ops.filter(o => o.do === "create").length;
  return { ops, count: chosen.size, contactsAfter };
}
