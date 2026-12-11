// A speaker who is also on our People page gets that photo, and its biography when the event has none.
import { TEAM } from "./siteData.js";

const key = name => String(name).toLowerCase().replace(/^\s*(prof\.?|dr\.?|er\.?|mr\.?|ms\.?)\s+/g, "").replace(/^\s*(dr\.?)\s+/, "").trim();
const team = new Map(TEAM.map(m => [key(m.name), m]));

export function withProfile(speaker) {
  const person = team.get(key(speaker.name));
  return { ...speaker, bio: speaker.bio || person?.bio || "", photo: person?.photo, url: person?.url };
}
