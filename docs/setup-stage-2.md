# Writing posts: setup

## Now, to try it on the preview

1. In Supabase, open **SQL Editor > New query**.
2. Paste all of `supabase/migrations/0004_posts.sql` and press **Run**. It only adds things; the live site is unaffected.
3. Open the preview link, add `/account`, sign in, and choose **Write a post**.

The preview uses the same database as the live site. Untick **Email members** while testing,
and press **Take off the website** on test posts before this goes live.

A post published from the preview appears on the preview after the next rebuild.

## Who can write

- Organisers and admins can write, review and publish.
- A member can write after an admin ticks **Can write posts** on the Members page.
- Members send posts for review. They cannot publish.

## At go-live (after merging into main)

1. In Vercel: **mldsn-web > Settings > Git > Deploy Hooks**. Name it `posts`, branch `main`, create, copy the address.
   Treat it like a password: paste it only into Supabase, never into chat, email or the code.
2. In Supabase's SQL Editor, paste `supabase/migrations/0005_scheduling.sql`, replace
   `PASTE-THE-DEPLOY-HOOK-ADDRESS-HERE` with that address, and **Run**.

Publishing then rebuilds the website in a few minutes. Scheduled posts are checked every 10 minutes.

## Good to know

- **Email:** ticking the box emails members once the page is live; keep the publishing page open until it says so.
  Scheduled posts are not emailed by themselves: send them from Announcements.
- **Pictures** are shrunk before upload (1 MB at most). The free plan holds 1 GB; when it is full, uploads fail.
  The first paid step is Supabase Pro.
- **Rebuilds:** each publish uses one Vercel build.
- **Older posts:** organisers can edit them under **Update an older post**. The text is copied unchanged.
  The APIs post is written in HTML and is still edited in the code.
- **If a build cannot read the database** it stops, and the previous version of the site stays online.
