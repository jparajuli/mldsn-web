-- Lets an event session run up to 5 hours (300 minutes) instead of 60. Run once in the
-- Supabase SQL editor. Existing sessions are not changed. Contains no member data and no secrets.

alter table public.event_sessions drop constraint if exists event_sessions_minutes_check;
alter table public.event_sessions
  add constraint event_sessions_minutes_check check (minutes between 15 and 300);
