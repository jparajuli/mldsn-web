// What readers get from member-written text, and that existing posts are unaffected.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import matter from "gray-matter";
import { createRenderer } from "../src/lib/markdown.js";

const safe = createRenderer({ safe: true });
const trusted = createRenderer({ safe: false });

const attacks = [
  '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '<iframe src="https://evil.example"></iframe>',
  '[x](javascript:alert(1))', '[x](JaVaScRiPt:alert(1))', '[x](&#106;avascript:alert(1))', '[x](<javascript:alert(1)>)',
  '[x](data:text/html,<script>alert(1)</script>)', '![x](javascript:alert(1))', '![a" onerror="alert(1)](https://a.example/x.png)',
  '[x](https://a.example/"onmouseover="alert(1))', '[x](https://a.example "t\\" onmouseover=\\"alert(1)")',
  ':::callout <img src=x onerror=alert(1)>\n<script>alert(1)</script>\n:::', '```"><script>alert(1)</script>\ncode\n```',
  '$$\n\\href{javascript:alert(1)}{x}\n$$', '\\( \\htmlData{x="><img src=x onerror=alert(1)>}{y} \\)',
  'text <a href="javascript:alert(1)">y</a>', '| <svg onload=alert(1)> |\n|---|\n| a |', '<javascript:alert(1)>',
];

// Every tag that comes out, with its attributes (ignoring KaTeX's escaped text copy).
const tags = html => html.match(/<[a-zA-Z][^>]*>/g) ?? [];

test("member text cannot add scripts, handlers or unsafe links", () => {
  for (const attack of attacks) {
    for (const tag of tags(safe(attack))) {
      assert.doesNotMatch(tag, /^<(script|iframe|object|embed|style|form)\b/i, attack);
      const bare = tag.replace(/="[^"]*"/g, '=""'); // attribute names only
      assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${attack} -> ${tag}`);
      for (const [, url] of tag.matchAll(/\s(?:href|src)="([^"]*)"/g)) assert.doesNotMatch(url, /^\s*(javascript|data|vbscript|&)/i, `${attack} -> ${tag}`);
    }
  }
});

test("existing Markdown posts look the same through the safe renderer", () => {
  let checked = 0;
  for (const name of fs.readdirSync("content/blog")) {
    if (name === "demystifying-apis-2026.md") continue; // written in HTML, stays a file
    const { content } = matter(fs.readFileSync(`content/blog/${name}`, "utf8"));
    assert.equal(safe(content), trusted(content), name);
    checked++;
  }
  assert.ok(checked >= 7);
});
