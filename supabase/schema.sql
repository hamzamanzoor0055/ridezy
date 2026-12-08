-- ============================================================================
--  Ridezy — Database Schema, Triggers, RPC Functions & Realtime
--  "Every Journey Starts Together."
--
--  Run this file FIRST in Supabase Dashboard -> SQL Editor, then run
--  supabase/rls_policies.sql. Safe to re-run.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

-- Profiles: one row per auth.users entry, created automatically by a trigger.
create table if not exists public.profiles (
  id               uuid primary key,
  full_name        text        not null default '',
  email            text        not null default '',
  -- International format without "+", e.g. 923001234567
  whatsapp_number  text        not null default '',
  city             text        not null default '',
  university       text        not null default '',
  vehicle_model    text,
  vehicle_color    text,
  vehicle_plate    text,
  avatar_url       text,
  is_edu_verified  boolean     not null default false,
  created_at       timestamptz not null default now(),
  constraint profiles_id_fkey foreign key (id) references auth.users (id) on delete cascade
);

-- Rides published by drivers.
create table if not exists public.rides (
  id                uuid primary key default gen_random_uuid(),
  driver_id         uuid        not null default auth.uid(),
  city              text        not null,
  university        text        not null,
  direction         text        not null default 'to_uni',
  gender_preference text        not null default 'any' check (gender_preference in ('any', 'female_only')),
  pickup_area       text        not null,
  pickup_lat        double precision not null,
  pickup_lng        double precision not null,
  departure_time    timestamptz not null,
  total_seats       integer     not null check (total_seats > 0),
  available_seats   integer     not null check (available_seats >= 0),
  fare_per_seat     numeric(10, 2) not null default 0 check (fare_per_seat >= 0),
  vehicle_model     text        not null,
  vehicle_color     text        not null,
  vehicle_plate     text        not null,
  notes             text,
  status            text        not null default 'open',
  created_at        timestamptz not null default now(),
  constraint rides_direction_check check (direction in ('to_uni', 'from_uni')),
  constraint rides_status_check    check (status in ('open', 'full', 'in_progress', 'completed', 'cancelled', 'expired')),
  constraint rides_seats_check     check (available_seats <= total_seats),
  constraint rides_lat_check       check (pickup_lat between -90 and 90),
  constraint rides_lng_check       check (pickup_lng between -180 and 180),
  constraint rides_driver_id_fkey  foreign key (driver_id) references public.profiles (id) on delete cascade
);

-- A passenger's request for seats on a ride.
create table if not exists public.bookings (
  id               uuid primary key default gen_random_uuid(),
  ride_id          uuid        not null,
  passenger_id     uuid        not null default auth.uid(),
  -- Optional pickup pin the passenger dropped along the driver's route;
  -- accepted stops bend the driver's route.
  pickup_lat       double precision,
  pickup_lng       double precision,
  pickup_label     text,
  seats_requested  integer     not null default 1 check (seats_requested > 0),
  status           text        not null default 'pending',
  cancelled_at     timestamptz,
  is_late_cancel   boolean     not null default false,
  created_at       timestamptz not null default now(),
  constraint bookings_status_check        check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'expired', 'no_show')),
  -- One request per passenger per ride.
  constraint bookings_ride_passenger_key  unique (ride_id, passenger_id),
  constraint bookings_ride_id_fkey        foreign key (ride_id)      references public.rides (id)    on delete cascade,
  constraint bookings_passenger_id_fkey   foreign key (passenger_id) references public.profiles (id) on delete cascade
);

-- In-app chat between a driver and a passenger, attached to their booking.
create table if not exists public.messages (
  id               uuid primary key default gen_random_uuid(),
  booking_id       uuid        not null references public.bookings (id) on delete cascade,
  sender_id        uuid        not null references public.profiles (id) on delete cascade,
  content          text        not null check (char_length(trim(content)) > 0),
  created_at       timestamptz not null default now()
);

-- Post-ride ratings and reviews left by accepted passengers for completed rides.
create table if not exists public.ratings (
  id          uuid primary key default gen_random_uuid(),
  ride_id     uuid        not null,
  reviewer_id uuid        not null default auth.uid() references public.profiles (id) on delete cascade,
  driver_id   uuid        not null references public.profiles (id) on delete cascade,
  score       integer     not null check (score between 1 and 5),
  tags        text[]      not null default '{}',
  comment     text,
  created_at  timestamptz not null default now(),
  constraint ratings_ride_reviewer_key unique (ride_id, reviewer_id),
  constraint ratings_ride_id_fkey      foreign key (ride_id) references public.rides (id) on delete restrict
);

-- Passenger-posted ride requests ("looking for a ride" board on Ride Feed).
create table if not exists public.ride_requests (
  id             uuid primary key default gen_random_uuid(),
  passenger_id   uuid        not null default auth.uid() references public.profiles (id) on delete cascade,
  city           text        not null,
  university     text        not null,
  direction      text        not null default 'to_uni',
  pickup_area    text        not null,
  destination    text        not null,
  departure_time timestamptz not null,
  seats_needed   integer     not null default 1 check (seats_needed between 1 and 4),
  notes          text,
  status         text        not null default 'open',
  created_at     timestamptz not null default now(),
  constraint ride_requests_direction_check check (direction in ('to_uni', 'from_uni')),
  constraint ride_requests_status_check    check (status in ('open', 'fulfilled', 'cancelled'))
);

-- Real-time in-app notifications for bookings and ride status updates.
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid        not null references public.profiles (id) on delete cascade,
  type       text        not null default 'info',
  title      text        not null,
  message    text        not null,
  link       text,
  is_read    boolean     not null default false,
  created_at timestamptz not null default now()
);

comment on table public.profiles      is 'Public profile for each auth user. Private columns (email, whatsapp_number) are protected by column-level grants.';
comment on table public.rides         is 'A ride published by a driver. available_seats is decremented only when a booking is accepted.';
comment on table public.bookings      is 'A passenger seat request. Status changes go through the accept/reject/cancel RPCs.';
comment on table public.messages      is 'In-app chat for a booking. Only the passenger and the driver can read it (RLS), and new rows reach them over Supabase Realtime.';
comment on table public.ratings       is 'Post-ride ratings left by accepted passengers after a ride is completed. One rating per passenger per ride.';
comment on table public.ride_requests is 'Open ride requests posted by passengers looking for a driver on their route.';
comment on table public.notifications is 'Per-user in-app notifications delivered live over Supabase Realtime.';

comment on column public.profiles.whatsapp_number is 'International format without +, e.g. 923001234567. Readable only through get_my_profile() and get_booking_contact().';
comment on column public.rides.direction         is 'to_uni = heading to campus, from_uni = heading away from campus';
comment on column public.rides.gender_preference is '''any'' or ''female_only''. A driver-declared preference: female-only rides show a badge and can be filtered in the feed.';

-- Indexes for the ride feed, "My Rides", chat, and driver rating lookups.
create index if not exists rides_feed_idx
  on public.rides (city, university, direction, departure_time)
  where status = 'open' and available_seats > 0;
create index if not exists rides_driver_idx     on public.rides (driver_id, departure_time desc);
create index if not exists bookings_ride_idx    on public.bookings (ride_id, created_at);
create index if not exists bookings_passenger_idx on public.bookings (passenger_id);
create index if not exists messages_booking_idx on public.messages (booking_id, created_at);
create index if not exists ratings_driver_idx   on public.ratings (driver_id);
create index if not exists ratings_reviewer_idx on public.ratings (reviewer_id);
create index if not exists ride_requests_feed_idx
  on public.ride_requests (departure_time asc)
  where status = 'open';
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);


-- ----------------------------------------------------------------------------
-- 2. AUTO-CREATE A PROFILE ON SIGN-UP
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_verified boolean;
begin
  v_verified := (
    (new.email_confirmed_at is not null or coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google')
    and coalesce(new.email, '') ~* '\.edu(\.pk)?$'
  );

  insert into public.profiles (id, full_name, email, whatsapp_number, city, university, avatar_url, is_edu_verified)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'whatsapp_number', ''),
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    coalesce(new.raw_user_meta_data ->> 'university', ''),
    new.raw_user_meta_data ->> 'avatar_url',
    v_verified
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email and profiles.is_edu_verified synced when a user confirms
-- (or updates) their email in auth.users.
create or replace function public.handle_user_email_confirmed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_verified boolean;
begin
  v_verified := (
    (new.email_confirmed_at is not null or coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google')
    and coalesce(new.email, '') ~* '\.edu(\.pk)?$'
  );

  update public.profiles
     set email = coalesce(new.email, ''),
         is_edu_verified = v_verified
   where id = new.id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_email_confirmed on auth.users;
create trigger on_auth_user_email_confirmed
  after update of email_confirmed_at, email on auth.users
  for each row execute function public.handle_user_email_confirmed();

-- Guard ride updates: departure_time can only change while no bookings are accepted.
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

drop trigger if exists guard_ride_update_trg on public.rides;
create trigger guard_ride_update_trg
  before update on public.rides
  for each row execute function public.guard_ride_update();


-- ----------------------------------------------------------------------------
-- 3. INTERNAL HELPERS & RPC FUNCTIONS
-- ----------------------------------------------------------------------------

-- Internal notification writer (never granted to anon / authenticated; called
-- only from security definer RPCs and database triggers).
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

-- DB-driven notification triggers -------------------------------------------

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

drop trigger if exists bookings_notify_created_trg on public.bookings;
create trigger bookings_notify_created_trg
  after insert on public.bookings
  for each row execute function public.trg_notify_booking_created();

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

drop trigger if exists bookings_notify_status_trg on public.bookings;
create trigger bookings_notify_status_trg
  after update of status on public.bookings
  for each row execute function public.trg_notify_booking_status();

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

drop trigger if exists rides_notify_status_trg on public.rides;
create trigger rides_notify_status_trg
  after update of status on public.rides
  for each row execute function public.trg_notify_ride_status();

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

drop trigger if exists messages_notify_insert_trg on public.messages;
create trigger messages_notify_insert_trg
  after insert on public.messages
  for each row execute function public.trg_notify_new_message();

create or replace function public.trg_notify_new_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reviewer_name text;
  v_pickup_area   text;
  v_university    text;
  v_comment       text;
  v_route         text;
  v_message       text;
begin
  if new.driver_id is null or new.driver_id = new.reviewer_id then
    return new;
  end if;

  select coalesce(nullif(trim(p.full_name), ''), 'A passenger')
    into v_reviewer_name
    from public.profiles p
   where p.id = new.reviewer_id;

  select r.pickup_area, r.university
    into v_pickup_area, v_university
    from public.rides r
   where r.id = new.ride_id;

  v_route := case
    when v_pickup_area is not null and v_university is not null
      then format(' for %s → %s', v_pickup_area, v_university)
    else ''
  end;

  v_comment := trim(coalesce(new.comment, ''));
  if char_length(v_comment) > 80 then
    v_comment := left(v_comment, 77) || '...';
  end if;

  v_message := case
    when v_comment <> ''
      then format('%s gave you %s/5%s: "%s"', coalesce(v_reviewer_name, 'A passenger'), new.score, v_route, v_comment)
    else
      format('%s gave you a %s-star rating%s.', coalesce(v_reviewer_name, 'A passenger'), new.score, v_route)
  end;

  perform public.notify(
    new.driver_id,
    'new_rating',
    format('New %s-Star Rating', new.score),
    v_message,
    '/profile'
  );

  return new;
end;
$$;

drop trigger if exists ratings_notify_insert_trg on public.ratings;
create trigger ratings_notify_insert_trg
  after insert on public.ratings
  for each row execute function public.trg_notify_new_rating();

-- accept_booking / cancel_booking / reject_booking take the booking-row lock
-- first and the ride-row lock second, always in that order, so two calls racing
-- on the same ride serialise instead of deadlocking.

-- Driver accepts a pending request. Atomically checks available seats,
-- marks the booking accepted, decrements available_seats, and sets status = 'full' at 0.
create or replace function public.accept_booking(booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings;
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

-- Driver declines a pending request.
create or replace function public.reject_booking(booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings;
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
    raise exception 'Only pending requests can be rejected' using errcode = 'P0004';
  end if;

  select r.driver_id = auth.uid() into v_is_driver
  from public.rides r
  where r.id = v_booking.ride_id;

  if v_is_driver is distinct from true then
    raise exception 'Only the driver of this ride can reject requests' using errcode = '42501';
  end if;

  update public.bookings set status = 'rejected' where id = booking_id;
end;
$$;

-- Passenger cancels their own request. Restores seats, reopens a 'full' ride if
-- it has not departed, and records cancelled_at + is_late_cancel (< 60m to departure).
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

-- Driver lifecycle RPCs (status changes never happen via direct table updates).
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

  update public.rides set status = 'cancelled' where id = cancel_ride.ride_id;

  update public.bookings
     set status         = 'cancelled',
         cancelled_at   = now(),
         is_late_cancel = false
   where bookings.ride_id = cancel_ride.ride_id
     and status in ('pending', 'accepted');
end;
$$;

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

-- Returns the caller's own full profile, private columns included.
create or replace function public.get_my_profile()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select to_jsonb(p) from public.profiles p where p.id = auth.uid()),
    'null'::jsonb
  );
$$;

-- Returns the other person's name and WhatsApp number, but only once the
-- booking is accepted and only to the two people it connects.
create or replace function public.get_booking_contact(booking_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_booking public.bookings;
  v_peer uuid;
  v_contact jsonb;
  v_is_driver boolean;
begin
  select * into v_booking
  from public.bookings b
  where b.id = booking_id;

  if not found then
    raise exception 'Booking not found' using errcode = 'P0002';
  end if;

  if v_booking.status <> 'accepted' then
    raise exception 'Contact details unlock once the request is accepted' using errcode = '42501';
  end if;

  select r.driver_id = auth.uid() into v_is_driver
  from public.rides r
  where r.id = v_booking.ride_id;

  if v_booking.passenger_id = auth.uid() then
    select r.driver_id into v_peer from public.rides r where r.id = v_booking.ride_id;
  elsif v_is_driver then
    v_peer := v_booking.passenger_id;
  else
    raise exception 'You are not part of this booking' using errcode = '42501';
  end if;

  select jsonb_build_object('full_name', p.full_name, 'whatsapp_number', p.whatsapp_number)
    into v_contact
    from public.profiles p
   where p.id = v_peer;

  return v_contact;
end;
$$;


-- ----------------------------------------------------------------------------
-- 4. REALTIME — in-app chat
-- ----------------------------------------------------------------------------
-- Adds public.messages to the supabase_realtime publication so new chat
-- messages reach participants over postgres_changes.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

-- Hourly scheduled job via pg_cron to expire stale rides (> 2h past departure).
do $$
begin
  create extension if not exists pg_cron with schema extensions;
exception
  when others then
    raise notice 'pg_cron could not be enabled automatically (%). Enable pg_cron in Dashboard -> Database -> Extensions.', sqlerrm;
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
