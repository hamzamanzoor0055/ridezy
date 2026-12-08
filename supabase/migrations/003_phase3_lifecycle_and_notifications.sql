-- ============================================================================
--  Migration 003 — Phase 3: Ride Lifecycle, DB Notification Triggers & Expiry
--
--  Idempotent (safe to re-run). Covers:
--    3.1 Statuses: rides (open, full, in_progress, completed, cancelled, expired)
--        and bookings (pending, accepted, rejected, cancelled, expired, no_show),
--        plus bookings.cancelled_at and bookings.is_late_cancel.
--    3.2 Server-side RPCs: accept_booking (auto-full at 0 seats), cancel_booking
--        (reopens full ride if not departed, records late cancel), cancel_ride,
--        start_ride (departure window: -60m to +3h), complete_ride, delete_ride,
--        mark_no_show, and expire_stale_rides() + hourly pg_cron job.
--    3.3 DB-driven notification triggers via public.notify() for booking request,
--        accepted/rejected, passenger cancelled, ride cancelled, ride started,
--        ride completed (?rateRide=<id>), chat message (?openChat=<id>), no-show.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. COLUMNS, CONSTRAINTS & INDEXES (3.1)
-- ----------------------------------------------------------------------------

alter table public.bookings
  add column if not exists cancelled_at   timestamptz,
  add column if not exists is_late_cancel boolean not null default false;

-- Normalise any legacy 'active' rows and mark 0-seat open rides as 'full'.
update public.rides set status = 'open' where status = 'active';
update public.rides set status = 'full' where status = 'open' and available_seats = 0;

alter table public.rides drop constraint if exists rides_status_check;
alter table public.rides
  add constraint rides_status_check
  check (status in ('open', 'full', 'in_progress', 'completed', 'cancelled', 'expired'));

alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings
  add constraint bookings_status_check
  check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'expired', 'no_show'));

drop index if exists public.rides_feed_idx;
create index rides_feed_idx
  on public.rides (city, university, direction, departure_time)
  where status = 'open' and available_seats > 0;


-- ----------------------------------------------------------------------------
-- 2. NOTIFICATION TRIGGERS (3.3)
-- ----------------------------------------------------------------------------

-- 2a. New booking request -> notify driver
create or replace function public.trg_notify_booking_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver_id      uuid;
  v_pickup_area    text;
  v_university     text;
  v_passenger_name text;
begin
  if new.status <> 'pending' then
    return new;
  end if;

  select r.driver_id, r.pickup_area, r.university
    into v_driver_id, v_pickup_area, v_university
    from public.rides r
   where r.id = new.ride_id;

  select coalesce(nullif(trim(p.full_name), ''), 'A student')
    into v_passenger_name
    from public.profiles p
   where p.id = new.passenger_id;

  perform public.notify(
    v_driver_id,
    'booking_request',
    'New Ride Request',
    format(
      '%s requested %s seat%s on %s → %s.',
      coalesce(v_passenger_name, 'A student'),
      new.seats_requested,
      case when new.seats_requested = 1 then '' else 's' end,
      v_pickup_area,
      v_university
    ),
    '/my-rides'
  );

  return new;
end;
$$;

revoke execute on function public.trg_notify_booking_created() from public, anon, authenticated;

drop trigger if exists bookings_notify_created_trg on public.bookings;
create trigger bookings_notify_created_trg
  after insert on public.bookings
  for each row execute function public.trg_notify_booking_created();


-- 2b. Booking status changed -> notify passenger (accepted/rejected/no_show) or driver (passenger cancelled)
create or replace function public.trg_notify_booking_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver_id      uuid;
  v_pickup_area    text;
  v_university     text;
  v_ride_status    text;
  v_driver_name    text;
  v_passenger_name text;
begin
  if old.status is not distinct from new.status then
    return new;
  end if;

  select r.driver_id, r.pickup_area, r.university, r.status
    into v_driver_id, v_pickup_area, v_university, v_ride_status
    from public.rides r
   where r.id = new.ride_id;

  select coalesce(nullif(trim(p.full_name), ''), 'Your driver')
    into v_driver_name
    from public.profiles p
   where p.id = v_driver_id;

  select coalesce(nullif(trim(p.full_name), ''), 'A passenger')
    into v_passenger_name
    from public.profiles p
   where p.id = new.passenger_id;

  if new.status = 'accepted' then
    perform public.notify(
      new.passenger_id,
      'booking_accepted',
      'Booking Accepted',
      format('%s accepted your seat request for %s → %s.', v_driver_name, v_pickup_area, v_university),
      '/my-rides'
    );
  elsif new.status = 'rejected' then
    perform public.notify(
      new.passenger_id,
      'booking_rejected',
      'Booking Declined',
      format('%s declined your seat request for %s → %s.', v_driver_name, v_pickup_area, v_university),
      '/my-rides'
    );
  elsif new.status = 'cancelled' and v_ride_status <> 'cancelled' then
    -- Only notify the driver when the passenger cancelled (not when cancel_ride() cancelled the whole ride).
    perform public.notify(
      v_driver_id,
      'booking_cancelled',
      'Booking Cancelled',
      format(
        '%s cancelled their %s on %s → %s.',
        v_passenger_name,
        case when old.status = 'accepted' then 'confirmed booking' else 'seat request' end,
        v_pickup_area,
        v_university
      ),
      '/my-rides'
    );
  elsif new.status = 'no_show' then
    perform public.notify(
      new.passenger_id,
      'no_show',
      'Marked as No-Show',
      format('You were marked as a no-show on %s → %s.', v_pickup_area, v_university),
      '/my-rides'
    );
  end if;

  return new;
end;
$$;

revoke execute on function public.trg_notify_booking_status() from public, anon, authenticated;

drop trigger if exists bookings_notify_status_trg on public.bookings;
create trigger bookings_notify_status_trg
  after update of status on public.bookings
  for each row execute function public.trg_notify_booking_status();


-- 2c. Ride status changed -> notify affected passengers (cancelled / in_progress / completed)
create or replace function public.trg_notify_ride_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver_name  text;
  v_passenger_id uuid;
begin
  if old.status is not distinct from new.status then
    return new;
  end if;

  select coalesce(nullif(trim(p.full_name), ''), 'Your driver')
    into v_driver_name
    from public.profiles p
   where p.id = new.driver_id;

  if new.status = 'cancelled' then
    for v_passenger_id in
      select b.passenger_id
        from public.bookings b
       where b.ride_id = new.id
         and b.status in ('pending', 'accepted')
    loop
      perform public.notify(
        v_passenger_id,
        'ride_cancelled',
        'Ride Cancelled',
        format('%s cancelled the ride %s → %s.', v_driver_name, new.pickup_area, new.university),
        '/my-rides'
      );
    end loop;
  elsif new.status = 'in_progress' then
    for v_passenger_id in
      select b.passenger_id
        from public.bookings b
       where b.ride_id = new.id
         and b.status = 'accepted'
    loop
      perform public.notify(
        v_passenger_id,
        'ride_started',
        'Ride Started',
        format('%s has started the trip %s → %s!', v_driver_name, new.pickup_area, new.university),
        '/my-rides'
      );
    end loop;
  elsif new.status = 'completed' then
    for v_passenger_id in
      select b.passenger_id
        from public.bookings b
       where b.ride_id = new.id
         and b.status = 'accepted'
    loop
      perform public.notify(
        v_passenger_id,
        'ride_completed',
        'Ride Completed — Rate Your Trip',
        format('Your trip to %s is complete. Tap to rate %s.', new.university, v_driver_name),
        format('/my-rides?rateRide=%s', new.id)
      );
    end loop;
  end if;

  return new;
end;
$$;

revoke execute on function public.trg_notify_ride_status() from public, anon, authenticated;

drop trigger if exists rides_notify_status_trg on public.rides;
create trigger rides_notify_status_trg
  after update of status on public.rides
  for each row execute function public.trg_notify_ride_status();


-- 2d. New chat message -> notify the other participant with deep link
create or replace function public.trg_notify_new_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_passenger_id uuid;
  v_driver_id    uuid;
  v_recipient_id uuid;
  v_sender_name  text;
  v_preview      text;
begin
  select b.passenger_id, r.driver_id
    into v_passenger_id, v_driver_id
    from public.bookings b
    join public.rides r on r.id = b.ride_id
   where b.id = new.booking_id;

  if new.sender_id = v_driver_id then
    v_recipient_id := v_passenger_id;
  elsif new.sender_id = v_passenger_id then
    v_recipient_id := v_driver_id;
  else
    return new;
  end if;

  select coalesce(nullif(trim(p.full_name), ''), 'Someone')
    into v_sender_name
    from public.profiles p
   where p.id = new.sender_id;

  v_preview := case
    when char_length(new.content) > 80 then left(new.content, 77) || '...'
    else new.content
  end;

  perform public.notify(
    v_recipient_id,
    'chat',
    format('New message from %s', coalesce(v_sender_name, 'Someone')),
    v_preview,
    format('/my-rides?openChat=%s', new.booking_id)
  );

  return new;
end;
$$;

revoke execute on function public.trg_notify_new_message() from public, anon, authenticated;

drop trigger if exists messages_notify_insert_trg on public.messages;
create trigger messages_notify_insert_trg
  after insert on public.messages
  for each row execute function public.trg_notify_new_message();


-- ----------------------------------------------------------------------------
-- 3. LIFECYCLE RPC FUNCTIONS (3.2 & 3.4)
-- ----------------------------------------------------------------------------

-- Driver accepts a pending request. Decrements seats and flips the ride to
-- 'full' when available_seats reaches 0.
create or replace function public.accept_booking(booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking   public.bookings;
  v_is_driver boolean;
begin
  select * into v_booking
  from public.bookings b
  where b.id = booking_id
  for update;

  if not found then
    raise exception 'Booking not found' using errcode = 'P0002';
  end if;

  if v_booking.status <> 'pending' then
    raise exception 'Only pending requests can be accepted' using errcode = 'P0004';
  end if;

  select r.driver_id = auth.uid() into v_is_driver
  from public.rides r
  where r.id = v_booking.ride_id
  for update;

  if v_is_driver is distinct from true then
    raise exception 'Only the driver of this ride can accept requests' using errcode = '42501';
  end if;

  update public.rides
     set available_seats = available_seats - v_booking.seats_requested,
         status = case
           when available_seats - v_booking.seats_requested = 0 then 'full'
           else 'open'
         end
   where id = v_booking.ride_id
     and status = 'open'
     and available_seats >= v_booking.seats_requested;

  if not found then
    if not exists (select 1 from public.rides r where r.id = v_booking.ride_id and r.status = 'open') then
      raise exception 'This ride is no longer open for requests' using errcode = 'P0005';
    end if;
    raise exception 'Not enough seats available' using errcode = 'P0003';
  end if;

  update public.bookings set status = 'accepted' where id = booking_id;
end;
$$;

-- Passenger cancels their own pending/accepted booking. Restores seats, reopens
-- a 'full' ride if it has not departed, and records cancelled_at + is_late_cancel.
create or replace function public.cancel_booking(booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings;
  v_ride    public.rides;
  v_late    boolean;
begin
  select * into v_booking
  from public.bookings b
  where b.id = booking_id
  for update;

  if not found then
    raise exception 'Booking not found' using errcode = 'P0002';
  end if;

  if v_booking.passenger_id is distinct from auth.uid() then
    raise exception 'Only the passenger who made this booking can cancel it' using errcode = '42501';
  end if;

  if v_booking.status not in ('pending', 'accepted') then
    return;
  end if;

  select * into v_ride
  from public.rides r
  where r.id = v_booking.ride_id
  for update;

  if not found then
    raise exception 'Ride not found' using errcode = 'P0002';
  end if;

  if v_ride.status in ('in_progress', 'completed', 'cancelled', 'expired') then
    raise exception 'Cannot cancel a booking once the ride is %', replace(v_ride.status, '_', ' ')
      using errcode = 'P0005';
  end if;

  v_late := (
    v_booking.status = 'accepted'
    and v_ride.departure_time <= now() + interval '60 minutes'
  );

  if v_booking.status = 'accepted' then
    update public.rides
       set available_seats = least(available_seats + v_booking.seats_requested, total_seats),
           status = case
             when status = 'full' and departure_time > now() then 'open'
             else status
           end
     where id = v_booking.ride_id;
  end if;

  update public.bookings
     set status         = 'cancelled',
         cancelled_at   = now(),
         is_late_cancel = v_late
   where id = booking_id;
end;
$$;

-- Driver cancels an open/full ride and cancels all pending/accepted bookings on it.
create or replace function public.cancel_ride(ride_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ride public.rides;
begin
  select * into v_ride
  from public.rides r
  where r.id = cancel_ride.ride_id
  for update;

  if not found then
    raise exception 'Ride not found' using errcode = 'P0002';
  end if;

  if v_ride.driver_id is distinct from auth.uid() then
    raise exception 'Only the driver of this ride can cancel it' using errcode = '42501';
  end if;

  if v_ride.status not in ('open', 'full') then
    raise exception 'Only open or full rides can be cancelled' using errcode = 'P0005';
  end if;

  -- Step 1 fires rides_notify_status_trg while bookings are still pending/accepted,
  -- notifying every affected passenger.
  update public.rides set status = 'cancelled' where id = cancel_ride.ride_id;

  -- Step 2 cancels those bookings; bookings_notify_status_trg sees ride.status = 'cancelled'
  -- and skips sending individual passenger-cancelled alerts to the driver.
  update public.bookings
     set status         = 'cancelled',
         cancelled_at   = now(),
         is_late_cancel = false
   where bookings.ride_id = cancel_ride.ride_id
     and status in ('pending', 'accepted');
end;
$$;

-- Driver starts an open/full ride within [-60 minutes, +3 hours] of departure_time.
create or replace function public.start_ride(ride_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ride public.rides;
begin
  select * into v_ride
  from public.rides r
  where r.id = start_ride.ride_id
  for update;

  if not found then
    raise exception 'Ride not found' using errcode = 'P0002';
  end if;

  if v_ride.driver_id is distinct from auth.uid() then
    raise exception 'Only the driver of this ride can start it' using errcode = '42501';
  end if;

  if v_ride.status not in ('open', 'full') then
    raise exception 'Only open or full rides can be started' using errcode = 'P0005';
  end if;

  if now() < v_ride.departure_time - interval '60 minutes' then
    raise exception 'You can start this ride up to 60 minutes before its scheduled departure'
      using errcode = 'P0005';
  end if;

  if now() > v_ride.departure_time + interval '3 hours' then
    raise exception 'The departure window for this ride has passed (more than 3 hours after departure)'
      using errcode = 'P0005';
  end if;

  update public.rides set status = 'in_progress' where id = start_ride.ride_id;
end;
$$;

-- Driver completes an in-progress ride.
create or replace function public.complete_ride(ride_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ride public.rides;
begin
  select * into v_ride
  from public.rides r
  where r.id = complete_ride.ride_id
  for update;

  if not found then
    raise exception 'Ride not found' using errcode = 'P0002';
  end if;

  if v_ride.driver_id is distinct from auth.uid() then
    raise exception 'Only the driver of this ride can complete it' using errcode = '42501';
  end if;

  if v_ride.status <> 'in_progress' then
    raise exception 'Only rides in progress can be completed' using errcode = 'P0005';
  end if;

  update public.rides set status = 'completed' where id = complete_ride.ride_id;
end;
$$;

-- Driver deletes their own open/cancelled ride when it has no accepted bookings or ratings.
create or replace function public.delete_ride(ride_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ride public.rides;
begin
  select * into v_ride
  from public.rides r
  where r.id = delete_ride.ride_id
  for update;

  if not found then
    raise exception 'Ride not found' using errcode = 'P0002';
  end if;

  if v_ride.driver_id is distinct from auth.uid() then
    raise exception 'Only the driver of this ride can delete it' using errcode = '42501';
  end if;

  if v_ride.status not in ('open', 'cancelled') then
    raise exception 'Only open or cancelled rides can be deleted' using errcode = 'P0005';
  end if;

  if exists (
    select 1 from public.bookings b
    where b.ride_id = delete_ride.ride_id and b.status = 'accepted'
  ) then
    raise exception 'Cannot delete a ride that has accepted passengers' using errcode = 'P0005';
  end if;

  if exists (
    select 1 from public.ratings rt
    where rt.ride_id = delete_ride.ride_id
  ) then
    raise exception 'Cannot delete a ride that has ratings' using errcode = 'P0005';
  end if;

  delete from public.rides where id = delete_ride.ride_id;
end;
$$;

-- Driver marks an accepted passenger as no_show while the ride is in_progress.
create or replace function public.mark_no_show(booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings;
  v_ride    public.rides;
begin
  select * into v_booking
  from public.bookings b
  where b.id = mark_no_show.booking_id
  for update;

  if not found then
    raise exception 'Booking not found' using errcode = 'P0002';
  end if;

  select * into v_ride
  from public.rides r
  where r.id = v_booking.ride_id
  for update;

  if not found then
    raise exception 'Ride not found' using errcode = 'P0002';
  end if;

  if v_ride.driver_id is distinct from auth.uid() then
    raise exception 'Only the driver of this ride can mark a passenger as no-show' using errcode = '42501';
  end if;

  if v_ride.status <> 'in_progress' then
    raise exception 'Passengers can only be marked no-show while the ride is in progress' using errcode = 'P0005';
  end if;

  if v_booking.status <> 'accepted' then
    raise exception 'Only accepted bookings can be marked as no-show' using errcode = 'P0004';
  end if;

  update public.bookings set status = 'no_show' where id = mark_no_show.booking_id;
end;
$$;

-- Scheduled expiry worker: expires open/full rides > 2h past departure and any
-- stale pending bookings on them.
create or replace function public.expire_stale_rides()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  with expired_rides as (
    update public.rides
       set status = 'expired'
     where status in ('open', 'full')
       and departure_time < now() - interval '2 hours'
    returning id
  ),
  expired_bookings as (
    update public.bookings b
       set status = 'expired'
      from expired_rides er
     where b.ride_id = er.id
       and b.status = 'pending'
  )
  select count(*)::integer into v_count from expired_rides;

  return coalesce(v_count, 0);
end;
$$;


-- ----------------------------------------------------------------------------
-- 4. PRIVILEGES, RLS UPDATES & HOURLY PG_CRON SCHEDULE
-- ----------------------------------------------------------------------------

-- Revoke direct client DELETE on rides (all deletions go through delete_ride RPC).
revoke all on table public.rides from anon, authenticated;
grant select, insert on table public.rides to authenticated;
grant update (notes, departure_time) on table public.rides to authenticated;
drop policy if exists "Drivers can delete their own rides" on public.rides;

-- Preserve late cancellations and no-shows permanently on bookings.
drop policy if exists "Passengers can remove their closed bookings" on public.bookings;
create policy "Passengers can remove their closed bookings"
  on public.bookings for delete to authenticated
  using (
    passenger_id = auth.uid()
    and status in ('rejected', 'cancelled', 'expired')
    and not is_late_cancel
  );

revoke execute on function public.accept_booking(uuid)     from public, anon;
revoke execute on function public.cancel_booking(uuid)     from public, anon;
revoke execute on function public.cancel_ride(uuid)        from public, anon;
revoke execute on function public.start_ride(uuid)         from public, anon;
revoke execute on function public.complete_ride(uuid)      from public, anon;
revoke execute on function public.delete_ride(uuid)        from public, anon;
revoke execute on function public.mark_no_show(uuid)       from public, anon;
revoke execute on function public.expire_stale_rides()     from public, anon, authenticated;

grant execute on function public.accept_booking(uuid)      to authenticated;
grant execute on function public.cancel_booking(uuid)      to authenticated;
grant execute on function public.cancel_ride(uuid)         to authenticated;
grant execute on function public.start_ride(uuid)          to authenticated;
grant execute on function public.complete_ride(uuid)       to authenticated;
grant execute on function public.delete_ride(uuid)         to authenticated;
grant execute on function public.mark_no_show(uuid)        to authenticated;

-- Schedule hourly expiry job via pg_cron (enable pg_cron in Dashboard -> Database -> Extensions if not yet active).
do $$
begin
  create extension if not exists pg_cron with schema extensions;
exception
  when others then
    raise notice 'pg_cron extension could not be enabled automatically (%). Enable pg_cron in Dashboard -> Database -> Extensions and re-run Migration 003.', sqlerrm;
end;
$$;

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.unschedule(jobid)
      from cron.job
     where jobname = 'ridezy-expire-stale-rides';

    perform cron.schedule(
      'ridezy-expire-stale-rides',
      '0 * * * *',
      'select public.expire_stale_rides();'
    );
  end if;
end;
$$;

notify pgrst, 'reload schema';
