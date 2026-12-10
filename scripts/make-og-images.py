"""Make the 1200x630 pictures shown when a link is shared.

Run from the project folder after `npm install`:  python3 scripts/make-og-images.py
Needs Python with Playwright and Chromium.
"""
import base64, html, json, pathlib, re
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "public" / "og"
out.mkdir(parents=True, exist_ok=True)

def data(path, mime):
    return f"data:{mime};base64," + base64.b64encode((root / path).read_bytes()).decode()

fonts = f"""
@font-face{{font-family:Head;font-weight:700;src:url({data('node_modules/@fontsource/source-serif-4/files/source-serif-4-latin-700-normal.woff2','font/woff2')})}}
@font-face{{font-family:Body;src:url({data('node_modules/@fontsource/mukta/files/mukta-latin-400-normal.woff2','font/woff2')})}}
"""

def field(text, name):
    m = re.search(rf'^{name}:\s*(.+)$', text, re.M)
    value = m.group(1).strip() if m else ""
    return json.loads(value) if value.startswith('"') else value

def card(title, author):
    size = 68 if len(title) < 60 else 54
    return f"""<style>{fonts}
body{{margin:0;width:1200px;height:630px;background:#FAF7F1;color:#1F1D1A;font-family:Body;display:flex;flex-direction:column;justify-content:space-between;padding:70px 80px;box-sizing:border-box;border-top:18px solid #14614B}}
.name{{font-weight:700;font-family:Head;font-size:34px;border-bottom:3px solid #1F1D1A;padding-bottom:16px}}
h1{{font-family:Head;font-size:{size}px;line-height:1.18;margin:0}}
p{{margin:0;font-size:30px;color:#5C574F}}</style>
<div class="name">MLDSN Nepal</div><h1>{html.escape(title)}</h1><p>{html.escape(author)}</p>"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1200, "height": 630})
    for post in sorted((root / "content" / "blog").glob("*.md")):
        text = post.read_text()
        page.set_content(card(field(text, "title"), field(text, "author")))
        page.evaluate("document.fonts.ready")
        page.screenshot(path=str(out / f"{post.stem}.png"))
    # default picture for every other page
    page.set_content(f"""<style>body{{margin:0}}img{{width:1200px;height:630px;object-fit:cover;display:block}}</style>
<img src="{data('src/assets/events/kist-hall.jpg','image/jpeg')}">""")
    page.screenshot(path=str(out / "default.jpg"), type="jpeg", quality=82)
    browser.close()
print("Wrote", len(list(out.iterdir())), "images to public/og")
