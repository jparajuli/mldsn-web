-- Supabase no longer gives the server automatic access to new tables, so grant
-- exactly what the announcement sender needs. Run once, after 0002. Safe to repeat.
grant select                         on public.member_roles  to service_role;
grant select, update                 on public.announcements to service_role;
grant select, insert, update, delete on public.mail_contacts to service_role;
grant insert                         on public.activity_log  to service_role;
