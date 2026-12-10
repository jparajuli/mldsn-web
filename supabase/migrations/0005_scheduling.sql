-- Lets publishing rebuild the website, including posts scheduled for later.
-- Before running: make a deploy hook in Vercel (mldsn-web > Settings > Git > Deploy Hooks,
-- branch main) and put its address between the quotes below. Treat it like a password:
-- type it only into the Supabase SQL editor.
create extension if not exists pg_net;
create extension if not exists pg_cron;

insert into public.site_settings (key, value) values ('deploy_hook', 'PASTE-THE-DEPLOY-HOOK-ADDRESS-HERE')
on conflict (key) do update set value = excluded.value;

select cron.schedule('publish-due-posts', '*/10 * * * *', 'select public.publish_due()');
