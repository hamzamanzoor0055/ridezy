-- Ride lifecycle migration: open -> in_progress -> completed / cancelled.
-- Run once in the Supabase SQL editor on an existing database, then re-run
-- rls_policies.sql and the function definitions in schema.sql (section 3).
-- The driver can already update rides.status through the existing policy
-- "Drivers can edit or cancel their own rides" (driver_id = auth.uid()).

alter table public.rides drop constraint if exists rides_status_check;
update public.rides set status = 'open' where status = 'active';
alter table public.rides
  add constraint rides_status_check check (status in ('open', 'full', 'in_progress', 'completed', 'cancelled'));
alter table public.rides alter column status set default 'open';

drop index if exists public.rides_feed_idx;
create index rides_feed_idx
  on public.rides (city, university, direction, departure_time)
  where status = 'open';
