# Writing a blog post

Add a file to `content/blog/`. The file name becomes the address:
`my-first-post.md` appears at `/blog/my-first-post`. Do not rename a file after
sharing its link.

```
---
title: "A clear title"
excerpt: "One or two sentences shown in lists and link previews."
tags: ["Mathematics"]
author: "Your Name"
authorRole: "What you do"
date: "December 10, 2026"
order: 0
image: "/images/blog/my-photo.jpg"     # optional, put the file in public/images/blog/
imageAlt: "What the picture shows"
---

Text in Markdown.
```

* `order` sets the position in lists. Lower numbers come first.
* If the author name matches someone on the People page, their photo is shown.
* Code: put it between three backticks and name the language, for example `python`.
* Maths: `\( x^2 \)` inside a sentence, or `$$ ... $$` on its own lines.
* A boxed note: `:::callout Title`, the text, then `:::`.

After adding a post, run `python3 scripts/make-og-images.py` to make its link
preview card (needs Python with Playwright). Without one, the site's default
picture is used.
