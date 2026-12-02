-- Capacity tab (Admin, Capacity): usage history, limits and a measuring function. Safe to run twice.

create table if not exists capacity_samples (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  db_bytes bigint not null default 0,
  storage_bytes bigint not null default 0,
  students integer not null default 0,
  exam_live integer not null default 0
);
create index if not exists capacity_samples_at_idx on capacity_samples (at desc);
alter table capacity_samples enable row level security;   -- no policies: only the server (service role) can use it
revoke all on capacity_samples from anon, authenticated;

alter table site_settings drop constraint if exists site_settings_key_check;
alter table site_settings add constraint site_settings_key_check
  check (key in ('hr', 'workspace', 'event', 'notify_mode', 'proof_retention', 'capacity'));
insert into site_settings (key, value) values
  ('capacity', '{"plan":"free","dbMb":500,"storageMb":1024,"users":50000,"examLive":50,"alertPct":70,"protectPct":90}'::jsonb)
  on conflict (key) do nothing;

-- Database size and stored-file size, measured by the database itself.
create or replace function capacity_snapshot() returns json
language sql security definer set search_path = public, storage as $$
  select json_build_object(
    'db_bytes', pg_database_size(current_database()),
    'storage_bytes', coalesce((select sum((metadata->>'size')::bigint) from storage.objects), 0)
  );
$$;
revoke all on function capacity_snapshot() from public, anon, authenticated;
grant execute on function capacity_snapshot() to service_role;
