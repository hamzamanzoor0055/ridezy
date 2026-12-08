-- ============================================================================
--  Ridezy — Column Grants, Helper Functions & Row Level Security (RLS)
--
--  Run this file SECOND in Supabase Dashboard -> SQL Editor, right after
--  supabase/schema.sql. Safe to re-run.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. COLUMN-LEVEL PRIVACY ON PROFILES
-- ----------------------------------------------------------------------------
-- Private columns (email, whatsapp_number) are withheld from general SELECTs
-- and handed out only via get_my_profile() and get_booking_contact().
-- email is set exclusively from auth.users by handle_new_user() — never by client writes.

revoke all on table public.profiles from anon, authenticated;
grant select (id, full_name, city, university, vehicle_model, vehicle_color, vehicle_plate, avatar_url, is_edu_verified, created_at)
  on table public.profiles to authenticated;

grant insert (id, full_name, whatsapp_number, city, university, vehicle_model, vehicle_color, vehicle_plate, avatar_url)
  on table public.profiles to authenticated;
grant update (full_name, whatsapp_number, city, university, vehicle_model, vehicle_color, vehicle_plate, avatar_url)
  on table public.profiles to authenticated;


-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS (used by RLS policies)
-- ----------------------------------------------------------------------------
-- SECURITY DEFINER avoids infinite RLS recursion between rides and bookings.

create or replace function public.is_ride_passenger(ride uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.bookings b
    where b.ride_id = ride and b.passenger_id = auth.uid()
  );
$$;

create or replace function public.is_ride_driver(ride uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.rides r
    where r.id = ride and r.driver_id = auth.uid()
  );
$$;

create or replace function public.can_request_ride(ride uuid, seats integer)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.rides r
    where r.id = ride
      and r.status = 'open'
      and r.driver_id <> auth.uid()
      and r.available_seats >= seats
  );
$$;

-- True when the caller is the passenger on this booking or the driver of its ride.
create or replace function public.is_booking_participant(booking uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.bookings b
    join public.rides r on r.id = b.ride_id
    where b.id = booking
      and (b.passenger_id = auth.uid() or r.driver_id = auth.uid())
  );
$$;

-- True when the caller owns the ride, it is open or cancelled, and it has
-- neither accepted bookings nor ratings.
create or replace function public.can_delete_ride(ride uuid)
returns boolean
language sql stable security definer set search_path = ''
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


-- ----------------------------------------------------------------------------
-- 3. ENABLE ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------

alter table public.profiles      enable row level security;
alter table public.rides         enable row level security;
alter table public.bookings      enable row level security;
alter table public.messages      enable row level security;
alter table public.ratings       enable row level security;
alter table public.ride_requests enable row level security;
alter table public.notifications enable row level security;


-- ----------------------------------------------------------------------------
-- 4. POLICIES
-- ----------------------------------------------------------------------------

-- Profiles ---------------------------------------------------------------
drop policy if exists "Profiles are visible to signed-in users" on public.profiles;
create policy "Profiles are visible to signed-in users"
  on public.profiles for select to authenticated
  using (true);

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Rides ------------------------------------------------------------------
-- Status, seat changes, and deletions happen exclusively through security definer RPCs.
revoke all on table public.rides from anon, authenticated;
grant select, insert on table public.rides to authenticated;
grant update (notes, departure_time) on table public.rides to authenticated;

drop policy if exists "Active rides are visible to signed-in users" on public.rides;
create policy "Active rides are visible to signed-in users"
  on public.rides for select to authenticated
  using (status = 'open' or driver_id = auth.uid() or public.is_ride_passenger(id));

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

-- Bookings ---------------------------------------------------------------
revoke all on table public.bookings from anon, authenticated;
grant select, insert, delete on table public.bookings to authenticated;

drop policy if exists "Passengers see their bookings and drivers see requests on their rides" on public.bookings;
create policy "Passengers see their bookings and drivers see requests on their rides"
  on public.bookings for select to authenticated
  using (passenger_id = auth.uid() or public.is_ride_driver(ride_id));

drop policy if exists "Passengers can request seats" on public.bookings;
create policy "Passengers can request seats"
  on public.bookings for insert to authenticated
  with check (
    passenger_id = auth.uid()
    and status = 'pending'
    and seats_requested > 0
    and public.can_request_ride(ride_id, seats_requested)
  );

drop policy if exists "Passengers can remove their closed bookings" on public.bookings;
create policy "Passengers can remove their closed bookings"
  on public.bookings for delete to authenticated
  using (
    passenger_id = auth.uid()
    and status in ('rejected', 'cancelled', 'expired')
    and not is_late_cancel
  );

-- Messages ---------------------------------------------------------------
-- Table privileges + RLS policies for authenticated booking participants.
revoke all on table public.messages from anon, authenticated;
grant select, insert on table public.messages to authenticated;

drop policy if exists "Booking participants can read messages" on public.messages;
create policy "Booking participants can read messages"
  on public.messages for select to authenticated
  using (public.is_booking_participant(booking_id));

drop policy if exists "Booking participants can send messages" on public.messages;
create policy "Booking participants can send messages"
  on public.messages for insert to authenticated
  with check (public.is_booking_participant(booking_id) and sender_id = auth.uid());

-- Ratings ----------------------------------------------------------------
revoke all on table public.ratings from anon, authenticated;
grant select, insert on table public.ratings to authenticated;

drop policy if exists "Ratings are visible to signed-in users" on public.ratings;
create policy "Ratings are visible to signed-in users"
  on public.ratings for select to authenticated
  using (true);

drop policy if exists "Accepted passengers can rate completed rides" on public.ratings;
create policy "Accepted passengers can rate completed rides"
  on public.ratings for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and exists (
      select 1
      from public.bookings b
      join public.rides r on r.id = b.ride_id
      where b.ride_id = ratings.ride_id
        and b.passenger_id = auth.uid()
        and b.status = 'accepted'
        and r.driver_id = ratings.driver_id
        and r.status = 'completed'
    )
  );

-- Ride Requests ----------------------------------------------------------
revoke all on table public.ride_requests from anon, authenticated;
grant select, insert, update, delete on table public.ride_requests to authenticated;

drop policy if exists "Open ride requests are visible to signed-in users" on public.ride_requests;
create policy "Open ride requests are visible to signed-in users"
  on public.ride_requests for select to authenticated
  using (status = 'open' or passenger_id = auth.uid());

drop policy if exists "Students can post ride requests" on public.ride_requests;
create policy "Students can post ride requests"
  on public.ride_requests for insert to authenticated
  with check (passenger_id = auth.uid());

drop policy if exists "Students can update their own ride requests" on public.ride_requests;
create policy "Students can update their own ride requests"
  on public.ride_requests for update to authenticated
  using (passenger_id = auth.uid())
  with check (passenger_id = auth.uid());

drop policy if exists "Students can delete their own ride requests" on public.ride_requests;
create policy "Students can delete their own ride requests"
  on public.ride_requests for delete to authenticated
  using (passenger_id = auth.uid());

-- Notifications ----------------------------------------------------------
-- Notifications are inserted exclusively by public.notify() (security definer).
revoke all on table public.notifications from anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (is_read) on table public.notifications to authenticated;

drop policy if exists "Users can read their own notifications" on public.notifications;
create policy "Users can read their own notifications"
  on public.notifications for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Signed-in users can send notifications" on public.notifications;

drop policy if exists "Users can mark their own notifications read" on public.notifications;
create policy "Users can mark their own notifications read"
  on public.notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());


-- ----------------------------------------------------------------------------
-- 5. FUNCTION EXECUTE GRANTS
-- ----------------------------------------------------------------------------

revoke execute on function public.handle_new_user()                            from public, anon, authenticated;
revoke execute on function public.handle_user_email_confirmed()                from public, anon, authenticated;
revoke execute on function public.guard_ride_update()                          from public, anon, authenticated;
revoke execute on function public.notify(uuid, text, text, text, text)         from public, anon, authenticated;
revoke execute on function public.trg_notify_booking_created()                 from public, anon, authenticated;
revoke execute on function public.trg_notify_booking_status()                  from public, anon, authenticated;
revoke execute on function public.trg_notify_ride_status()                     from public, anon, authenticated;
revoke execute on function public.trg_notify_new_message()                     from public, anon, authenticated;
revoke execute on function public.trg_notify_new_rating()                      from public, anon, authenticated;
revoke execute on function public.expire_stale_rides()                         from public, anon, authenticated;
revoke execute on function public.is_ride_passenger(uuid)                      from public, anon;
revoke execute on function public.is_ride_driver(uuid)                         from public, anon;
revoke execute on function public.can_request_ride(uuid, integer)              from public, anon;
revoke execute on function public.is_booking_participant(uuid)                 from public, anon;
revoke execute on function public.can_delete_ride(uuid)                        from public, anon;
revoke execute on function public.accept_booking(uuid)                         from public, anon;
revoke execute on function public.reject_booking(uuid)                         from public, anon;
revoke execute on function public.cancel_booking(uuid)                         from public, anon;
revoke execute on function public.start_ride(uuid)                             from public, anon;
revoke execute on function public.complete_ride(uuid)                          from public, anon;
revoke execute on function public.cancel_ride(uuid)                            from public, anon;
revoke execute on function public.delete_ride(uuid)                            from public, anon;
revoke execute on function public.mark_no_show(uuid)                           from public, anon;
revoke execute on function public.get_my_profile()                             from public, anon;
revoke execute on function public.get_booking_contact(uuid)                    from public, anon;

grant execute on function public.is_ride_passenger(uuid)         to authenticated;
grant execute on function public.is_ride_driver(uuid)            to authenticated;
grant execute on function public.can_request_ride(uuid, integer) to authenticated;
grant execute on function public.is_booking_participant(uuid)    to authenticated;
grant execute on function public.can_delete_ride(uuid)           to authenticated;
grant execute on function public.accept_booking(uuid)            to authenticated;
grant execute on function public.reject_booking(uuid)            to authenticated;
grant execute on function public.cancel_booking(uuid)            to authenticated;
grant execute on function public.start_ride(uuid)                to authenticated;
grant execute on function public.complete_ride(uuid)             to authenticated;
grant execute on function public.cancel_ride(uuid)               to authenticated;
grant execute on function public.delete_ride(uuid)               to authenticated;
grant execute on function public.mark_no_show(uuid)              to authenticated;
grant execute on function public.get_my_profile()                to authenticated;
grant execute on function public.get_booking_contact(uuid)       to authenticated;

notify pgrst, 'reload schema';
