# Stage 1 setup: sign-in and roles

About half an hour. Use aimldsn@gmail.com for the accounts and add a second owner.
Menu names on these sites change from time to time; the nearest match is the one.

**Keys:** never paste a password, a "secret" key, a "service_role" key or the Google
client secret into chat, email or this repository.

## 1. Supabase project
1. Sign up at supabase.com and create a project on the Free plan, for example `mldsn`.
2. Pick a region near Nepal (Mumbai or Singapore). Save the database password in a password manager.
3. Open **SQL Editor**, paste all of `supabase/migrations/0001_signin_roles.sql`, and press **Run** once.

## 2. Google sign-in
1. In console.cloud.google.com create a project, then open **Google Auth Platform**.
2. **Branding:** app name `MLDSN Nepal`, support email aimldsn@gmail.com.
3. **Audience:** External, then **Publish app** (otherwise only listed test users can sign in).
4. **Clients:** create a client of type **Web application**.
   - Authorised JavaScript origin: `https://mldsnnepal.org`
   - Authorised redirect URI: the **Callback URL** that Supabase shows under
     Authentication > Sign In / Providers > Google.
5. Copy the client ID and secret into that Supabase Google screen, enable it and save.
6. On the same Providers screen, turn **Email** off for now. It comes back when our own
   mail sender is set up (stage 3).

## 3. Where people return after signing in
Supabase > Authentication > **URL Configuration**:
- Site URL: `https://mldsnnepal.org`
- Redirect URLs, add both:
  - `https://mldsnnepal.org/account`
  - `https://*-jhanak-parajuli-s-projects.vercel.app/account`

## 4. Connect the preview site
1. In Supabase open the project's **API Keys** page. Copy the **Project URL** and the
   **publishable** key. These two are public by design.
2. Vercel > mldsn-web > Settings > **Environment Variables**. Add for **Preview** only:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the publishable key
3. Redeploy the `members/stage-1` preview.

## 5. Make yourself the first admin
1. Open the preview, choose **Account**, and sign in with Google.
2. In the Supabase SQL Editor run this with your own address:

```sql
update public.member_roles set role = 'admin'
where user_id = (select id from auth.users where email = 'your-address@example.com');
```

3. Reload the account page. **Manage members** appears. Add a second admin there once
   they have signed in.

## What to try
- Change your details, tick and untick the email box, download your data.
- Sign in with a second Google account and check it cannot open `/admin/members`.
- Change that account's role from the admin account.
- Delete the second account.

## Going live
The two variables are also set for **Production**. While the Google app is in **Testing**,
only listed test users can sign in, at `https://mldsnnepal.org/account`.

Before real members arrive:
1. Approve the privacy page.
2. Set up the nightly private backup and the daily keep-awake request.
3. Complete Google's **Branding** page and **Publish app**.
4. Add `VITE_ACCOUNT_LINK` = `on` in Vercel (Production) and redeploy, to show the menu link.
