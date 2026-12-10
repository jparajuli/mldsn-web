// Blog posts live in content/blog/, one Markdown file each. See content/writing-a-post.md.
const files = import.meta.glob("../../content/blog/*.md", { eager: true, import: "default" });

export const POSTS = Object.values(files).sort((a, b) => a.order - b.order);
