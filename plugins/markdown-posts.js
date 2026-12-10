// Turns each content/blog/*.md file into a JavaScript module when the site is built,
// so Markdown, maths and code highlighting cost visitors no extra JavaScript.
//
// These files are trusted: they come from this repository. Posts written on the
// website are handled separately by scripts/fetch-posts.js, with the safe renderer.
import path from "node:path";
import matter from "gray-matter";
import { createRenderer, describe } from "../src/lib/markdown.js";

const render = createRenderer({ safe: false });

export default function markdownPosts() {
  return {
    name: "markdown-posts",
    transform(source, id) {
      if (!/[\\/]content[\\/]blog[\\/][^\\/]+\.md$/.test(id)) return null;
      const { data, content } = matter(source);
      for (const key of ["title", "excerpt", "author", "date", "tags"]) {
        if (!data[key]) this.error(`${path.basename(id)} is missing "${key}"`);
      }
      // A post written directly in HTML is used as it is, minus its old inline colours.
      const html = content.trim().startsWith("<")
        ? content.replace(/\sstyle="[^"]*"/g, "")
        : render(content);
      const post = {
        ...data,
        date: String(data.date),
        id: path.basename(id, ".md"),
        ...describe(html),
      };
      return { code: `export default ${JSON.stringify(post)};`, map: null };
    },
  };
}
