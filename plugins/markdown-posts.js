// Turns each content/blog/*.md file into a JavaScript module when the site is built,
// so Markdown, maths and code highlighting cost visitors no extra JavaScript.
//
// Posts are trusted: they come from this repository. If posts ever come from a
// database or a web editor, the HTML must be sanitised before it is shown.
import path from "node:path";
import matter from "gray-matter";
import { Marked } from "marked";
import katex from "katex";
import hljs from "highlight.js/lib/common";

const maths = (tex, displayMode) => katex.renderToString(tex.trim(), { displayMode, throwOnError: true });

const marked = new Marked({
  extensions: [
    {
      // :::callout Title ... :::
      name: "callout",
      level: "block",
      start: src => src.indexOf(":::callout"),
      tokenizer(src) {
        const m = /^:::callout[ \t]*([^\n]*)\n([\s\S]*?)\n:::[ \t]*(?:\n|$)/.exec(src);
        if (m) return { type: "callout", raw: m[0], title: m[1].trim(), body: m[2] };
      },
      renderer: t =>
        `<div class="callout"><p class="callout-title">${marked.parseInline(t.title)}</p>${marked.parse(t.body, { breaks: true })}</div>\n`,
    },
    {
      // $$ ... $$ on its own lines
      name: "mathBlock",
      level: "block",
      start: src => src.indexOf("$$"),
      tokenizer(src) {
        const m = /^\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/.exec(src);
        if (m) return { type: "mathBlock", raw: m[0], tex: m[1] };
      },
      renderer: t => maths(t.tex, true) + "\n",
    },
    {
      // \( ... \) inside a sentence. A single $ is left alone because posts mention money.
      name: "mathInline",
      level: "inline",
      start: src => src.indexOf("\\("),
      tokenizer(src) {
        const m = /^\\\(([\s\S]+?)\\\)/.exec(src);
        if (m) return { type: "mathInline", raw: m[0], tex: m[1] };
      },
      renderer: t => maths(t.tex, false),
    },
  ],
  renderer: {
    code({ text, lang: info }) {
      const lang = (info || "").trim().split(/\s+/)[0];
      const out = lang && hljs.getLanguage(lang) ? hljs.highlight(text, { language: lang }).value : escapeHtml(text);
      return `<pre><code class="hljs">${out}</code></pre>\n`;
    },
  },
});

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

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
        : marked.parse(content);
      const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      const post = {
        ...data,
        date: String(data.date),
        id: path.basename(id, ".md"),
        html,
        text,
        hasMath: html.includes('class="katex'),
        readTime: `${Math.max(1, Math.round(text.split(" ").length / 220))} min read`,
      };
      return { code: `export default ${JSON.stringify(post)};`, map: null };
    },
  };
}
