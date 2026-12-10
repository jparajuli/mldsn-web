// The writing area: a visual editor, with a plain Markdown view for full control.
import { useRef, useState } from "react";
import { useEditor, EditorContent, useEditorState } from "@tiptap/react";
import { MarkdownManager } from "@tiptap/markdown";
import { extensions } from "./extensions.js";
import { createRenderer, safeUrl } from "../lib/markdown.js";
import { uploadPicture } from "./pictures.js";
import "katex/dist/katex.min.css";

const render = createRenderer({ safe: true });
const manager = new MarkdownManager({ extensions });
const norm = html => html.replace(/\s+/g, " ").replace(/> </g, "><").trim();

// Would the visual editor show this text exactly as it is? If not, edit it as Markdown.
export function suitsVisual(source) {
  try { return norm(render(source)) === norm(render(manager.serialize(manager.parse(source)))); }
  catch { return false; }
}

export default function Body({ value, onChange, supabase, userId }) {
  const [fits] = useState(() => suitsVisual(value));
  const [visual, setVisual] = useState(fits);
  const [warned, setWarned] = useState(false);

  function toVisual() {
    if (!suitsVisual(value) && !warned) return setWarned(true);
    setVisual(true);
  }

  return (
    <div className="editor">
      <div className="editor-modes" role="group" aria-label="Editor view">
        <button type="button" aria-pressed={visual} onClick={toVisual}>Visual</button>
        <button type="button" aria-pressed={!visual} onClick={() => { setVisual(false); setWarned(false); }}>Markdown</button>
      </div>
      {warned && !visual && <p className="error">The visual view would change how some of this is laid out. Press Visual again to use it anyway.</p>}
      {visual
        ? <Visual value={value} onChange={onChange} supabase={supabase} userId={userId} />
        : <>
          <textarea className="source" aria-label="Post text in Markdown" value={value} rows="20" maxLength="100000" onChange={e => onChange(e.target.value)} />
          <p className="muted">Maths: \( x^2 \) in a sentence, $$ … $$ on its own lines. A boxed note: :::callout Title, the text, then :::</p>
        </>}
    </div>
  );
}

function Visual({ value, onChange, supabase, userId }) {
  const [panel, setPanel] = useState(null); // "link" | "image" | "mathInline" | "mathBlock"
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const file = useRef(null);

  const editor = useEditor({
    extensions,
    content: value,
    contentType: "markdown",
    editorProps: { attributes: { class: "article-body writing", "aria-label": "Post text", role: "textbox", "aria-multiline": "true" } },
    onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
  });
  const on = useEditorState({
    editor,
    selector: ({ editor }) => editor && ({
      h2: editor.isActive("heading", { level: 2 }), h3: editor.isActive("heading", { level: 3 }),
      bold: editor.isActive("bold"), italic: editor.isActive("italic"), link: editor.isActive("link"),
      bullet: editor.isActive("bulletList"), number: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"), code: editor.isActive("codeBlock"),
    }),
  });
  if (!editor) return null;
  const chain = () => editor.chain().focus();
  const open = name => { setPanel(panel === name ? null : name); setNote(""); setText(name === "link" ? editor.getAttributes("link").href || "" : ""); };

  async function insert() {
    setNote("");
    if (panel === "link") {
      if (!text) chain().unsetLink().run();
      else if (!safeUrl(text)) return setNote("A link starts with https://");
      else if (editor.state.selection.empty) chain().insertContent({ type: "text", text, marks: [{ type: "link", attrs: { href: text } }] }).run();
      else chain().setLink({ href: text }).run();
    } else if (panel === "image") {
      const picked = file.current.files[0];
      if (!picked) return setNote("Choose a picture.");
      if (!text.trim()) return setNote("Describe the picture, for readers who cannot see it.");
      setNote("Uploading…");
      try {
        const src = await uploadPicture(supabase, userId, picked);
        chain().setImage({ src, alt: text.trim().replace(/[\[\]]/g, "") }).run();
      } catch (error) { return setNote(error.message); }
    } else {
      if (!text.trim()) return setNote("Type the formula.");
      chain().insertContent({ type: panel, attrs: { tex: panel === "mathBlock" ? `\n${text.trim()}\n` : text.trim() } }).run();
    }
    setNote("");
    setPanel(null);
  }

  const button = (label, name, run, title) => (
    <button type="button" title={title} aria-label={title} aria-pressed={name ? Boolean(on?.[name]) : undefined}
      onMouseDown={e => e.preventDefault()} onClick={run}>{label}</button>
  );

  return (
    <>
      <div className="toolbar" role="toolbar" aria-label="Formatting">
        {button("H2", "h2", () => chain().toggleHeading({ level: 2 }).run(), "Heading")}
        {button("H3", "h3", () => chain().toggleHeading({ level: 3 }).run(), "Smaller heading")}
        {button(<strong>B</strong>, "bold", () => chain().toggleBold().run(), "Bold")}
        {button(<em>I</em>, "italic", () => chain().toggleItalic().run(), "Italic")}
        {button("• List", "bullet", () => chain().toggleBulletList().run(), "Bulleted list")}
        {button("1. List", "number", () => chain().toggleOrderedList().run(), "Numbered list")}
        {button("Quote", "quote", () => chain().toggleBlockquote().run(), "Quotation")}
        {button("Code", "code", () => chain().toggleCodeBlock().run(), "Code block")}
        {button("Link", "link", () => open("link"), "Link")}
        {button("Picture", null, () => open("image"), "Picture")}
        {button("x²", null, () => open("mathInline"), "Maths in a sentence")}
        {button("∑", null, () => open("mathBlock"), "Maths on its own line")}
        {button("Undo", null, () => chain().undo().run(), "Undo")}
        {button("Redo", null, () => chain().redo().run(), "Redo")}
      </div>
      {panel && (
        <div className="form insert">
          {panel === "image" && <label>Picture<input type="file" ref={file} accept="image/jpeg,image/png,image/webp" /></label>}
          <label>{{ link: "Web address (leave empty to remove the link)", image: "What the picture shows", mathInline: "Formula (LaTeX), such as x^2", mathBlock: "Formula (LaTeX)" }[panel]}
            <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); insert(); } }} />
          </label>
          <p className="actions">
            <button type="button" className="button" onClick={insert}>{panel === "link" ? "Set link" : "Insert"}</button>
            <button type="button" className="button quiet" onClick={() => setPanel(null)}>Cancel</button>
          </p>
          {note && <p className="muted" role="status">{note}</p>}
        </div>
      )}
      <EditorContent editor={editor} />
    </>
  );
}
