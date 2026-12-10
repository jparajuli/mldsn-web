// The announcement email. Used by the server to send and by the admin page to preview,
// so what you preview is what goes out. Everything typed is escaped.
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const paragraphs = body => String(body).replace(/\r/g, "").split(/\n{2,}/).map(p => p.trim()).filter(Boolean);

export function emailHtml({ title, body, link }, unsubscribe) {
  const text = paragraphs(body)
    .map(p => `<p style="margin:0 0 16px">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  const button = link
    ? `<p style="margin:0 0 24px"><a href="${esc(link)}" style="display:inline-block;background:#146349;color:#fff;padding:10px 22px;border-radius:4px;text-decoration:none">Read more</a></p>`
    : "";
  const stop = unsubscribe ? `<a href="${unsubscribe}" style="color:#555">Unsubscribe</a>` : "Unsubscribe link appears here.";
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#fff;color:#222;font:16px/1.5 Arial,sans-serif">
<div style="max-width:560px;margin:0 auto">
<p style="margin:0 0 20px;color:#146349;font-weight:bold">MLDSN Nepal</p>
<h1 style="font-size:22px;margin:0 0 16px">${esc(title)}</h1>
${text}${button}
<p style="margin:32px 0 0;border-top:1px solid #ddd;padding-top:12px;font-size:13px;color:#555">You get this because you agreed to email from MLDSN Nepal. ${stop}</p>
</div></body></html>`;
}

export const emailText = ({ title, body, link }, unsubscribe) => [
  title,
  ...paragraphs(body),
  ...(link ? [link] : []),
  `You get this because you agreed to email from MLDSN Nepal.${unsubscribe ? ` Unsubscribe: ${unsubscribe}` : ""}`,
].join("\n\n");
