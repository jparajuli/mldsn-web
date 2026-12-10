// Turns a post's Markdown into HTML. Used when the site is built and by the editor preview.
//   safe: false  files in this repository, which are trusted
//   safe: true   anything typed on the website: no HTML, only ordinary links and pictures
import { Marked } from "marked";
import katex from "katex";
import hljs from "highlight.js/lib/common";

export const escapeHtml = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Web and email addresses, or places on this site. Nothing that can run code.
export const safeUrl = (url, picture) =>
  (picture ? /^(https:\/\/|\/(?!\/))/i : /^(https?:\/\/|mailto:|\/(?!\/)|#)/i).test(String(url).trim());

export function createRenderer({ safe }) {
  const maths = (tex, displayMode) => katex.renderToString(tex.trim(), { displayMode, throwOnError: !safe });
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
      // Returning false means "render as usual".
      ...(safe && {
        html({ text }) { return escapeHtml(text); },
        link({ href, tokens }) { return safeUrl(href) ? false : this.parser.parseInline(tokens); },
        image({ href, text }) { return safeUrl(href, true) ? false : escapeHtml(text); },
      }),
    },
  });
  return source => marked.parse(source);
}

// The fields every post page needs, worked out from its HTML.
export function describe(html) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return { html, text, hasMath: html.includes('class="katex'), readTime: `${Math.max(1, Math.round(text.split(" ").length / 220))} min read` };
}
