// Shows what an organiser typed: paragraphs, "## headings", lists, **bold** and web addresses.
// Everything is placed as text by React, so nothing typed can run in the page.
const inline = text => text.split(/(\*\*[^*]+\*\*|https:\/\/[^\s<>()]+[^\s<>().,;:!?])/g).map((part, i) => {
  if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
  if (part.startsWith("https://")) return <a key={i} href={part} target="_blank" rel="noreferrer">{part}</a>;
  return part;
});

export default function SimpleText({ text }) {
  return String(text).replace(/\r/g, "").split(/\n{2,}/).map(block => block.trim()).filter(Boolean).map((block, i) => {
    if (block.startsWith("## ")) return <h2 key={i}>{block.slice(3)}</h2>;
    const lines = block.split("\n");
    if (lines.every(l => /^(\d+\.|-) /.test(l))) {
      const List = /^\d/.test(lines[0]) ? "ol" : "ul";
      return <List key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^(\d+\.|-) /, ""))}</li>)}</List>;
    }
    return <p key={i}>{inline(block)}</p>;
  });
}
