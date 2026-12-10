// What the visual editor understands. Maths and boxed notes use the same marks as
// the rest of the site, and are kept exactly as typed.
import { Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import katex from "katex";
import { safeUrl } from "../lib/markdown.js";

const formula = (name, inline, open, close, pattern) => Node.create({
  name,
  group: inline ? "inline" : "block",
  inline,
  atom: true,
  addAttributes: () => ({ tex: { default: "" } }),
  parseHTML: () => [{ tag: `${inline ? "span" : "div"}[data-${name.toLowerCase()}]`, getAttrs: el => ({ tex: el.textContent }) }],
  renderHTML({ node }) { return [inline ? "span" : "div", { [`data-${name.toLowerCase()}`]: "" }, node.attrs.tex]; },
  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement(inline ? "span" : "div");
      dom.className = "formula";
      dom.innerHTML = katex.renderToString(node.attrs.tex.trim() || "?", { displayMode: !inline, throwOnError: false });
      return { dom };
    };
  },
  markdownTokenizer: {
    name,
    level: inline ? "inline" : "block",
    start: src => src.indexOf(open),
    tokenize(src) {
      const m = pattern.exec(src);
      if (m) return { type: name, raw: m[0], tex: m[1] };
    },
  },
  parseMarkdown: token => ({ type: name, attrs: { tex: token.tex } }),
  renderMarkdown: node => `${open}${node.attrs.tex}${close}`,
});

const Callout = Node.create({
  name: "callout",
  group: "block",
  atom: true,
  addAttributes: () => ({ source: { default: "" } }),
  parseHTML: () => [{ tag: "div[data-callout]", getAttrs: el => ({ source: el.textContent }) }],
  renderHTML: ({ node }) => ["div", { "data-callout": "", class: "callout keep-lines" }, node.attrs.source],
  markdownTokenizer: {
    name: "callout",
    level: "block",
    start: src => src.indexOf(":::callout"),
    tokenize(src) {
      const m = /^(:::callout[^\n]*\n[\s\S]*?\n:::)[ \t]*(?:\n|$)/.exec(src);
      if (m) return { type: "callout", raw: m[0], source: m[1] };
    },
  },
  parseMarkdown: token => ({ type: "callout", attrs: { source: token.source } }),
  renderMarkdown: node => node.attrs.source,
});

export const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3, 4] },
    underline: false, // Markdown has no underline
    link: { openOnClick: false, isAllowedUri: url => safeUrl(url) },
  }),
  Image,
  formula("mathBlock", false, "$$", "$$", /^\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/),
  formula("mathInline", true, "\\(", "\\)", /^\\\(([\s\S]+?)\\\)/),
  Callout,
  Markdown,
];
