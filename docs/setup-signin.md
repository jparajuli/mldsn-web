# GitHub and LinkedIn sign-in

Never put a client secret in the repo, chat or email. It goes into Supabase only.

Callback address for both:
`https://ygbgaquefiikbnjntabd.supabase.co/auth/v1/callback`

## GitHub
1. GitHub > Settings > Developer settings > **OAuth Apps > New OAuth App**.
2. Application name `MLDSN Nepal`, homepage `https://mldsnnepal.org`, authorization
   callback URL as above. Leave **Enable Device Flow** off. Register.
3. Copy the **Client ID**, then **Generate a new client secret**.
4. Supabase > Authentication > Sign In / Providers > **GitHub**: turn on, paste both, save.

## LinkedIn
1. You need a LinkedIn Page that you administer (for MLDSN Nepal or MounTech Solution).
2. https://www.linkedin.com/developers/apps > **Create app**: name `MLDSN Nepal`, the Page,
   privacy policy `https://mldsnnepal.org/privacy`, a logo.
3. **Products** > **Sign In with LinkedIn using OpenID Connect** > Request access.
4. **Auth** tab: add the callback address under authorized redirect URLs. Check the scopes
   show `openid`, `profile`, `email`. Copy the Client ID and Client Secret.
5. Supabase > Authentication > Sign In / Providers > **LinkedIn (OIDC)**: turn on, paste both, save.

## Show the buttons
In Vercel add `VITE_GITHUB_SIGNIN` = `on` and/or `VITE_LINKEDIN_SIGNIN` = `on`, then redeploy.
Add one only after its provider is saved in Supabase.
