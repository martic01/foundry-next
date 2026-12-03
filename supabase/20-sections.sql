-- Homepage sections switch (Admin, Registration, Homepage sections): lets the admin show or hide the
-- Workspace, Event center and HR sections. All three are hidden until the admin turns them on. Safe to run twice.

alter table site_settings drop constraint if exists site_settings_key_check;
alter table site_settings add constraint site_settings_key_check
  check (key in ('hr', 'workspace', 'event', 'notify_mode', 'proof_retention', 'capacity', 'sections'));

insert into site_settings (key, value) values
  ('sections', '{"hr":false,"workspace":false,"event":false}'::jsonb)
  on conflict (key) do nothing;
