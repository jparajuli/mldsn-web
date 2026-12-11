// Events made on the website, collected when the site is built. The older ones stay in siteData.js.
const web = import.meta.glob("./generated/events.json", { eager: true, import: "default" });
export const WEB_EVENTS = Object.values(web).flat();
