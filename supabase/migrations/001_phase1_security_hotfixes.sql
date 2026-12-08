-- ============================================================================
--  Migration 001 — Phase 1: Security Hotfixes
--
--  Idempotent (safe to re-run). Covers:
--    1.1 Require status = 'pending' when inserting bookings; revoke direct UPDATE.
--    1.2 Internal public.notify() helper; revoke client INSERT on notifications.
--    1.3 Lock down rides UPDATE to (notes, departure_time without accepted
--        bookings), restrict DELETE on rides, set ratings.ride_id ON DELETE
--        RESTRICT, and route ride status transitions through security definer RPCs.
--    1.4 Remove email from profiles INSERT/UPDATE column grants.
--    1.5 Block cancel_booking when the ride is in_progress, completed or cancelled.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1.1 BOOKINGS — prevent self-accepted inserts & direct row updates
-- ----------------------------------------------------------------------------

revoke all on table public.bookings from anon, authenticated;
grant select, insert, delete on table public.bookings to authenticated;

drop policy if exists "Passengers can request seats" on public.bookings;
create policy "Passengers can request seats"
  on public.bookings for insert to authenticated
  with check (
    passenger_id = auth.uid()
    and status = 'pending'
    and seats_requested > 0
    and public.can_request_ride(ride_id, seats_requested)
  );


-- ----------------------------------------------------------------------------
-- 1.2 NOTIFICATIONS — internal notify() only; revoke client INSERT
-- ----------------------------------------------------------------------------

create or replace function public.notify(
  user_id uuid,
  type    text,
  title   text,
  message text,
  link    text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if notify.user_id is null then
    return;
  end if;

  insert into public.notifications (user_id, type, title, message, link)
  values (
    notify.user_id,
    coalesce(nullif(trim(notify.type), ''), 'info'),
    notify.title,
    notify.message,
    notify.link
  );
end;
$$;

revoke execute on function public.notify(uuid, text, text, text, text) from public, anon, authenticated;

drop policy if exists "Signed-in users can send notifications" on public.notifications;
revoke all on table public.notifications from anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (is_read) on table public.notifications to authenticated;


-- ----------------------------------------------------------------------------
-- 1.3 RIDES & RATINGS — prevent tampering and rating wipeouts
-- ----------------------------------------------------------------------------

-- Change ratings.ride_id foreign key from ON DELETE CASCADE to ON DELETE RESTRICT.
do $$
declare
  v_con text;
begin
  for v_con in
    select c.conname
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
    where c.conrelid = 'public.ratings'::regclass
      and c.contype = 'f'
      and a.attname = 'ride_id'
  loop
    execute format('alter table public.ratings drop constraint %I', v_con);
  end loop;

  alter table public.ratings
    add constraint ratings_ride_id_fkey
    foreign key (ride_id) references public.rides (id) on delete restrict;
end;
$$;

-- Revoke table-level UPDATE on rides; allow only notes & departure_time.
revoke all on table public.rides from anon, authenticated;
grant select, insert, delete on table public.rides to authenticated;
grant update (notes, departure_time) on table public.rides to authenticated;

-- Block changing departure_time once any passenger has been accepted.
create or replace function public.guard_ride_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.departure_time is distinct from old.departure_time then
    if exists (
      select 1 from public.bookings b
      where b.ride_id = old.id
        and b.status = 'accepted'
    ) then
      raise exception 'Departure time cannot be changed once passengers are accepted'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_ride_update() from public, anon, authenticated;

drop trigger if exists guard_ride_update_trg on public.rides;
create trigger guard_ride_update_trg
  before update on public.rides
  for each row execute function public.guard_ride_update();

-- Helper for restricted ride deletion: open or cancelled, no accepted bookings, no ratings.
create or replace function public.can_delete_ride(ride uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.rides r
    where r.id = ride
      and r.driver_id = auth.uid()
      and r.status in ('open', 'cancelled')
      and not exists (
        select 1 from public.bookings b
        where b.ride_id = r.id and b.status = 'accepted'
      )
      and not exists (
        select 1 from public.ratings rt
        where rt.ride_id = r.id
      )
  );
$$;

revoke execute on function public.can_delete_ride(uuid) from public, anon;
grant execute on function public.can_delete_ride(uuid) to authenticated;

drop policy if exists "Drivers can post rides" on public.rides;
create policy "Drivers can post rides"
  on public.rides for insert to authenticated
  with check (
    driver_id = auth.uid()
    and status = 'open'
    and available_seats = total_seats
  );

drop policy if exists "Drivers can edit or cancel their own rides" on public.rides;
drop policy if exists "Drivers can edit notes on their own rides" on public.rides;
create policy "Drivers can edit notes on their own rides"
  on public.rides for update to authenticated
  using (driver_id = auth.uid())
  with check (driver_id = auth.uid());

drop policy if exists "Drivers can delete their own rides" on public.rides;
create policy "Drivers can delete their own rides"
  on public.rides for delete to authenticated
  using (
    driver_id = auth.uid()
    and status in ('open', 'cancelled')
    and public.can_delete_ride(id)
  );

-- Server-side ride status transitions so drivers never write rides.status directly
-- (expanded with departure window checks & DB notifications in Phase 3).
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
  where r.id = ride_id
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

  update public.rides set status = 'in_progress' where id = ride_id;
end;
$$;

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
  where r.id = ride_id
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

  update public.rides set status = 'completed' where id = ride_id;
end;
$$;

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
  where r.id = ride_id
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

  update public.rides set status = 'cancelled' where id = ride_id;
end;
$$;

revoke execute on function public.start_ride(uuid)    from public, anon;
revoke execute on function public.complete_ride(uuid) from public, anon;
revoke execute on function public.cancel_ride(uuid)   from public, anon;
grant execute on function public.start_ride(uuid)     to authenticated;
grant execute on function public.complete_ride(uuid)  to authenticated;
grant execute on function public.cancel_ride(uuid)    to authenticated;


-- ----------------------------------------------------------------------------
-- 1.4 PROFILES — remove email from client INSERT / UPDATE column grants
-- ----------------------------------------------------------------------------

revoke all on table public.profiles from anon, authenticated;
grant select (id, full_name, city, university, vehicle_model, vehicle_color, vehicle_plate, avatar_url, created_at)
  on table public.profiles to authenticated;
grant insert (id, full_name, whatsapp_number, city, university, vehicle_model, vehicle_color, vehicle_plate, avatar_url)
  on table public.profiles to authenticated;
grant update (full_name, whatsapp_number, city, university, vehicle_model, vehicle_color, vehicle_plate, avatar_url)
  on table public.profiles to authenticated;


-- ----------------------------------------------------------------------------
-- 1.5 CANCEL_BOOKING — reject when ride is in_progress, completed or cancelled
-- ----------------------------------------------------------------------------

create or replace function public.cancel_booking(booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking     public.bookings;
  v_ride_status text;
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

  select r.status into v_ride_status
  from public.rides r
  where r.id = v_booking.ride_id
  for update;

  if not found then
    raise exception 'Ride not found' using errcode = 'P0002';
  end if;

  if v_ride_status in ('in_progress', 'completed', 'cancelled') then
    raise exception 'Cannot cancel a booking once the ride is %', replace(v_ride_status, '_', ' ')
      using errcode = 'P0005';
  end if;

  if v_booking.status = 'accepted' then
    update public.rides
       set available_seats = least(available_seats + v_booking.seats_requested, total_seats)
     where id = v_booking.ride_id
       and status not in ('in_progress', 'completed', 'cancelled');
  end if;

  update public.bookings set status = 'cancelled' where id = booking_id;
end;
$$;

revoke execute on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.cancel_booking(uuid) to authenticated;

notify pgrst, 'reload schema';
