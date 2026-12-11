-- Sends waiting event emails every 10 minutes. Run once, after the events code is
-- live on mldsnnepal.org (it needs the extensions from 0005). No secret is needed:
-- the address only sends emails that are already queued, within the daily limit.
select cron.schedule('send-event-mail', '*/10 * * * *', $$
  select net.http_post(url := 'https://mldsnnepal.org/api/events', body := '{"action": "process"}'::jsonb)
$$);
