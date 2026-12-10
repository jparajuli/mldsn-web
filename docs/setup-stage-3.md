# Stage 3 setup: blocking members and sending announcements

Never paste the Resend key or the Supabase secret key into chat, email or this
repository. They go only into Vercel's settings.

## 1. Database
Supabase > SQL Editor > paste all of `supabase/migrations/0002_blocking_announcements.sql`
and press **Run** once. The preview and the live site share one database; this change
does not break the live site.
Then do the same with `supabase/migrations/0003_server_access.sql`.

## 2. Resend account and sending domain
1. Sign up at resend.com (free).
2. **Domains > Add domain**: `mail.mldsnnepal.org`.
3. Resend shows a few DNS records. In GoDaddy > mldsnnepal.org > **DNS**, add each one
   exactly. GoDaddy adds `.mldsnnepal.org` itself, so leave that part out of the name.
4. Back in Resend press **Verify**. It can take from minutes to a day.
5. **API Keys > Create API key**, permission **Full access** (needed to manage contacts).

## 3. Keys in Vercel
Vercel > mldsn-web > Settings > **Environment Variables**. Add both for **Preview**
(and later **Production**), marked **Sensitive**:
- `RESEND_API_KEY` = the Resend key
- `SUPABASE_SECRET_KEY` = Supabase > Project Settings > **API Keys** > secret key

Then redeploy the preview.

## 4. Try it with test accounts only
1. Sign in on the preview, tick **Email me about MLDSN events** on your account page.
2. **Send an announcement**: write one, **Send a test to me**, then **Review and send**.
3. Click **Unsubscribe** in the email you receive.
4. With a second test account: block it, unblock it, remove it.

The preview uses the live database, so before sending, check the number of people
shown is only your test accounts. Do not tick **Show on the Announcements page**
for tests (it would appear on the live site once that is merged).

## Limits (free plan)
- Announcements: 1,000 contacts, any number of sends. The page warns from 900.
- Test emails: 100 a day, 3,000 a month.

## Optional: sign-in link by email
Once the domain is verified: Supabase > Authentication > **Emails > SMTP settings**, use
Resend's SMTP details; turn the Email provider on; add `VITE_EMAIL_SIGNIN` = `on` in Vercel.
