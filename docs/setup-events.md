# Setting up events (stage 1: events and registration)

Preview and live share one database. Use test addresses only until the branch is merged.

## 1. Database (needed)
Supabase > SQL Editor > New query. Paste the whole of `supabase/migrations/0006_events.sql` and press **Run**.
It adds new tables and one draft webinar. It changes nothing the live site uses.

Then do the same with `supabase/migrations/0008_certificates.sql` (attendance and certificates).

## 2. Try the sample webinar (on the preview link)
1. Open `/account` and sign in with your admin account, then choose **Run events**.
2. Open "Agentic AI: from chatbots to systems that act". Change anything you like.
3. Add a date and time (Nepal time) and a Google Meet link. Press **Save**, then **Publish**.
4. Choose **View page** and register. You should get an email with a calendar file.

To change it later, edit the same event and press **Save**. Moving the date emails everyone registered.

## 3. Registration without an account (when you are ready)
Guest registration stays closed until both keys below exist.
1. Create a free account at dash.cloudflare.com and open **Turnstile** > **Add widget**.
2. Hostnames: `mldsnnepal.org` and the preview's hostname. Mode: **Managed**.
3. Vercel > mldsn-web > Settings > Environment Variables, for Preview and Production:
   - `VITE_TURNSTILE_SITE_KEY`: the site key (public)
   - `TURNSTILE_SECRET_KEY`: the secret key (mark **Sensitive**; never paste it into chat or the repository)
4. Redeploy the preview.

## 4. After merging into main
Run `supabase/migrations/0010_undated_events.sql` once, after 0009. It lets organisers publish an event whose date is still to be announced, and adds the 5th National Workshop to **Run events** so it can be edited there. Run it **before** the site is rebuilt from this change, otherwise the 5th National Workshop is missing from the site until it is run.

Run `supabase/migrations/0009_session_length.sql` once. It lets a session run up to 300 minutes (5 hours); without it the database still refuses sessions longer than 60 minutes.

Run `supabase/migrations/0007_event_mail_schedule.sql` once. It sends waiting emails every 10 minutes,
including reminders. Before this, emails go only when someone registers or cancels, or when an
organiser presses **Send waiting emails now**.

## Limits
| Limit | What happens | First paid step |
| --- | --- | --- |
| Free Meet: 100 people, 60 minutes | Others cannot join; the call ends | Google Workspace (we use a paid plan, so sessions can run up to 5 hours) |
| 90 event emails a day (40 to new guests) | The rest wait for the next day | Resend Pro |
| Resend: 3,000 emails a month | Emails stop until the next month | Resend Pro |

A guest's personal link is signed with `SUPABASE_SECRET_KEY`. If that key is replaced, old links stop working.

## Certificates
1. In **Run events**, fill in the signatory's name and title and save.
2. Pressing **Join now** records attendance. You can tick or untick **Attended** in the registrations list.
3. After the last session ends, each attendee finds **View, download or share my certificate** on the event page
   (guests through the link in their email).

LinkedIn can only open certificate pages on the live site, not on previews.
