// The certificate of attendance, A4 landscape. Everything passed in is escaped.
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const certificateCss = `
@page { size: A4 landscape; margin: 0; }
.cert { box-sizing: border-box; width: 297mm; height: 209.6mm; position: relative; overflow: hidden; padding: 9mm; background: #fff; color: #1F1D1A; font-family: Mukta, system-ui, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.cert * { box-sizing: border-box; margin: 0; }
.cert-frame { height: 100%; border: 1.2mm solid #14614B; outline: .3mm solid #14614B; outline-offset: -3.4mm; padding: 12mm 18mm 10mm; display: flex; flex-direction: column; align-items: center; text-align: center; }
.cert-logos { width: 100%; display: flex; justify-content: space-between; align-items: center; }
.cert-mldsn { height: 17mm; }
.cert-mountech { height: 27mm; }
.cert h1 { font: 700 30pt 'Source Serif 4', Georgia, serif; color: #14614B; margin: 9mm 0 7mm; }
.cert-small { font-size: 13pt; color: #5C574F; }
.cert-name { font: 600 28pt 'Source Serif 4', Georgia, serif; border-bottom: .4mm solid #CFC8BA; min-width: 150mm; padding-bottom: 1mm; margin: 5mm 0 8mm; overflow-wrap: anywhere; }
.cert-event { font: 600 18pt 'Source Serif 4', Georgia, serif; max-width: 220mm; margin: 4mm 0 6mm; }
.cert-bottom { margin-top: auto; width: 100%; display: flex; justify-content: space-between; align-items: flex-end; font-size: 11pt; }
.cert-sign { width: 75mm; border-top: .3mm solid #1F1D1A; padding-top: 1.5mm; }
.cert-org { color: #5C574F; max-width: 90mm; }
.cert-draft { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-24deg); font: 700 120pt Mukta, sans-serif; color: rgba(166, 61, 42, .09); letter-spacing: 6mm; }
`;

export function certificateHtml({ participant, format, title, speakers, where, date, signatory, signatoryTitle, number, logos, draft }) {
  return `<div class="cert">${draft ? '<div class="cert-draft">DRAFT</div>' : ""}<div class="cert-frame">
<div class="cert-logos"><img class="cert-mldsn" src="${esc(logos.mldsn)}" alt="MLDSN"><img class="cert-mountech" src="${esc(logos.mountech)}" alt="MounTech Solution"></div>
<h1>Certificate of Attendance</h1>
<p class="cert-small">This is to certify that</p>
<p class="cert-name">${esc(participant)}</p>
<p class="cert-small">attended the ${esc(format)}</p>
<p class="cert-event">${esc(title)}</p>
<p class="cert-small">presented by ${esc(speakers)}<br>held ${esc(where)} on ${esc(date)}</p>
<div class="cert-bottom">
<p class="cert-org" style="text-align:left">Machine Learning and Data Science Network Nepal,<br>with MounTech Solution</p>
<p class="cert-sign"><strong>${esc(signatory)}</strong><br>${esc(signatoryTitle)}</p>
<p style="text-align:right">Certificate number<br><strong>${esc(number)}</strong></p>
</div></div></div>`;
}
