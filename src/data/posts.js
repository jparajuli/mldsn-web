// Posts come from two places: Markdown files in content/blog/ (see content/writing-a-post.md)
// and posts written on the website, collected by scripts/fetch-posts.js when the site is built.
// A post published on the website replaces a file with the same address.
const files = import.meta.glob("../../content/blog/*.md", { eager: true, import: "default" });
const web = import.meta.glob("./generated/posts.json", { eager: true, import: "default" });

const all = new Map([...Object.values(files), ...Object.values(web).flat()].map(p => [p.id, p]));
export const POSTS = [...all.values()].sort((a, b) => a.order - b.order);
