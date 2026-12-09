/**
 * Data access: every Supabase call the app makes lives in this file.
 *
 * Two rules come from the database design (see supabase/schema.sql & rls_policies.sql):
 *   - always name the columns when reading `profiles`;
 *   - save the profile with update() or insert(), never upsert().
 */

import { supabase } from './supabase'
import { dayRange } from './format'

// Private columns (email, whatsapp_number) are deliberately not listed.
const PERSON = 'id, full_name, avatar_url, university, is_edu_verified'
export const RIDE_WITH_DRIVER = `*, driver:profiles(${PERSON})`
const BOOKING_WITH_RIDE = `*, ride:rides(${RIDE_WITH_DRIVER})`
const BOOKING_WITH_PASSENGER = `*, passenger:profiles(${PERSON}, city)`

const FEED_LIMIT = 100

/** Booking statuses a passenger is allowed to clear before asking again (unless late-cancelled). */
export const CLOSED_BOOKINGS = ['rejected', 'cancelled', 'expired']

// ---------------------------------------------------------------------------
// Ride feed
// ---------------------------------------------------------------------------

/**
 * Turns "Bahria Town, Phase 7" into up to four quoted LIKE patterns. Each
 * pattern must match, so every search word has to appear in the pickup area.
 * Double quotes keep characters such as "-" and "." literal for PostgREST.
 */
export function pickupAreaPatterns(raw) {
  return String(raw ?? '')
    .split(/\s+/)
    .map((term) => term.replace(/[\\"%*]/g, ''))
    .filter(Boolean)
    .slice(0, 4)
    .map((term) => `"%${term}%"`)
}

/** Open rides with seats left matching the feed filters, soonest departure first. */
export async function fetchRideFeed({ city, university, direction, date, pickupArea, femaleOnly }) {
  let query = supabase
    .from('rides')
    .select(RIDE_WITH_DRIVER, { count: 'exact' })
    .eq('status', 'open')
    .gt('available_seats', 0)
    .eq('city', city)
    .order('departure_time', { ascending: true })
    .limit(FEED_LIMIT)

  if (direction && direction !== 'all') query = query.eq('direction', direction)
  if (university && university !== 'all') query = query.eq('university', university)
  if (femaleOnly) query = query.eq('gender_preference', 'female_only')

  if (date) {
    const { start, end } = dayRange(date)
    query = query.gte('departure_time', start.toISOString()).lt('departure_time', end.toISOString())
  } else {
    query = query.gte('departure_time', new Date().toISOString())
  }

  for (const pattern of pickupAreaPatterns(pickupArea)) query = query.ilike('pickup_area', pattern)

  const { data, error, count } = await query
  if (error) return { rides: [], count: 0, error }
  return { rides: data ?? [], count: count ?? data?.length ?? 0, error: null }
}

// ---------------------------------------------------------------------------
// Single ride + the viewer's own booking on it
// ---------------------------------------------------------------------------

export async function fetchRide(rideId) {
  const { data, error } = await supabase
    .from('rides')
    .select(RIDE_WITH_DRIVER)
    .eq('id', rideId)
    .maybeSingle()
  // A ride that is cancelled is only visible to its driver and its passengers,
  // so for everyone else it simply does not exist.
  return { ride: data ?? null, error }
}

export async function fetchMyBookingForRide(rideId, userId) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('ride_id', rideId)
    .eq('passenger_id', userId)
    .maybeSingle()
  return { booking: data ?? null, error }
}

/**
 * Asks for seats. A rejected or cancelled request is cleared first, because
 * the unique (ride_id, passenger_id) constraint allows one request per ride.
 * `pickup` ({ lat, lng, label }) is optional — the passenger's drop pin along
 * the driver's route, stored so accepted stops can bend the shared route.
 */
export async function requestSeats({ rideId, userId, seats, previousBooking, pickup }) {
  if (previousBooking && CLOSED_BOOKINGS.includes(previousBooking.status) && !previousBooking.is_late_cancel) {
    const { error } = await supabase.from('bookings').delete().eq('id', previousBooking.id)
    if (error) return { error }
  }
  const row = {
    ride_id: rideId,
    passenger_id: userId,
    seats_requested: seats,
    status: 'pending',
  }
  if (pickup && Number.isFinite(pickup.lat) && Number.isFinite(pickup.lng)) {
    row.pickup_lat = pickup.lat
    row.pickup_lng = pickup.lng
    row.pickup_label = pickup.label?.trim() || null
  }
  return supabase.from('bookings').insert(row)
}

/**
 * Accepted bookings on a ride that dropped a pickup pin — the stops the
 * driver's route bends through. Row-level security scopes the result: the
 * driver sees every stop, a passenger only their own.
 */
export async function fetchRideStops(rideId) {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, pickup_lat, pickup_lng, pickup_label, passenger:profiles(id, full_name)')
    .eq('ride_id', rideId)
    .eq('status', 'accepted')
    .order('created_at', { ascending: true })
  return { stops: data ?? [], error }
}

// ---------------------------------------------------------------------------
// Booking status changes — all go through the RPCs
// ---------------------------------------------------------------------------

export const acceptBooking = (bookingId) => supabase.rpc('accept_booking', { booking_id: bookingId })
export const rejectBooking = (bookingId) => supabase.rpc('reject_booking', { booking_id: bookingId })
export const cancelBooking = (bookingId) => supabase.rpc('cancel_booking', { booking_id: bookingId })
export const markNoShow = (bookingId) => supabase.rpc('mark_no_show', { booking_id: bookingId })

/**
 * The other person's name and WhatsApp number. Only works once the booking
 * is accepted and only for the passenger and the driver on that booking.
 */
export async function fetchBookingContact(bookingId) {
  const { data, error } = await supabase.rpc('get_booking_contact', { booking_id: bookingId })
  return { contact: data?.whatsapp_number ? data : null, error }
}

// ---------------------------------------------------------------------------
// My Rides
// ---------------------------------------------------------------------------

export async function fetchMyBookings(userId) {
  const { data, error } = await supabase
    .from('bookings')
    .select(BOOKING_WITH_RIDE)
    .eq('passenger_id', userId)
    .order('created_at', { ascending: false })
  return { bookings: data ?? [], error }
}

/** The driver's rides plus, for each, the passenger requests on it. */
export async function fetchMyPostedRides(userId) {
  const { data: rides, error } = await supabase
    .from('rides')
    .select('*')
    .eq('driver_id', userId)
    .order('departure_time', { ascending: false })
  if (error) return { rides: [], requestsByRide: {}, error }
  if (!rides || rides.length === 0) return { rides: [], requestsByRide: {}, error: null }

  const { data: requests, error: requestError } = await supabase
    .from('bookings')
    .select(BOOKING_WITH_PASSENGER)
    .in('ride_id', rides.map((ride) => ride.id))
    .order('created_at', { ascending: true })
  if (requestError) return { rides, requestsByRide: {}, error: requestError }

  const requestsByRide = {}
  for (const booking of requests ?? []) {
    (requestsByRide[booking.ride_id] ??= []).push(booking)
  }
  return { rides, requestsByRide, error: null }
}

// ---------------------------------------------------------------------------
// Posting and managing rides
// ---------------------------------------------------------------------------

/** Ride statuses that count as "active" for a driver or an accepted passenger. */
const ACTIVE_RIDE_STATUSES = ['open', 'full', 'in_progress']
/** Open / full rides are expired by the hourly job 2h after departure (see expire_stale_rides). */
const STALE_AFTER_MS = 2 * 60 * 60 * 1000

/** Active ride that has not ended: in progress, or open / full and not yet 2h past departure. */
function isUpcomingActive(ride, now = Date.now()) {
  if (!ride || !ACTIVE_RIDE_STATUSES.includes(ride.status)) return false
  if (ride.status === 'in_progress') return true
  return new Date(ride.departure_time).getTime() >= now - STALE_AFTER_MS
}

/**
 * The signed-in user's single most relevant upcoming ride: either a ride they
 * posted or one they hold an accepted booking on. A trip already in progress
 * wins; otherwise the soonest departure. Returns { nextUp: { ride, role } | null, error }.
 */
export async function fetchNextUpRide(userId) {
  if (!userId) return { nextUp: null, error: null }

  const [posted, booked] = await Promise.all([
    supabase
      .from('rides')
      .select('*')
      .eq('driver_id', userId)
      .in('status', ACTIVE_RIDE_STATUSES),
    supabase
      .from('bookings')
      .select('id, ride:rides(*)')
      .eq('passenger_id', userId)
      .eq('status', 'accepted'),
  ])
  if (posted.error) return { nextUp: null, error: posted.error }
  if (booked.error) return { nextUp: null, error: booked.error }

  const now = Date.now()
  const candidates = [
    ...(posted.data ?? []).map((ride) => ({ ride, role: 'driver' })),
    ...(booked.data ?? []).map((booking) => ({ ride: booking.ride, role: 'passenger' })),
  ].filter((entry) => isUpcomingActive(entry.ride, now))

  candidates.sort((a, b) => {
    const live = (entry) => (entry.ride.status === 'in_progress' ? 0 : 1)
    if (live(a) !== live(b)) return live(a) - live(b)
    return new Date(a.ride.departure_time) - new Date(b.ride.departure_time)
  })

  return { nextUp: candidates[0] ?? null, error: null }
}

export async function postRide(payload) {
  const { data, error } = await supabase.from('rides').insert(payload).select('id').single()
  return { id: data?.id ?? null, error }
}

/**
 * Driver lifecycle & deletion RPCs — the client never updates rides.status,
 * rides.available_seats, or deletes rides directly.
 */
export const startRide = (rideId) => supabase.rpc('start_ride', { ride_id: rideId })
export const completeRide = (rideId) => supabase.rpc('complete_ride', { ride_id: rideId })
export const cancelRide = (rideId) => supabase.rpc('cancel_ride', { ride_id: rideId })
export const deleteRide = (rideId) => supabase.rpc('delete_ride', { ride_id: rideId })

// ---------------------------------------------------------------------------
// Ratings & Reviews
// ---------------------------------------------------------------------------

/**
 * Fetches average rating and review count for a list of driver IDs.
 * Returns { ratingsByDriver: { [driverId]: { average, count } }, error }.
 */
export async function fetchDriverRatings(driverIds) {
  const uniqueIds = [...new Set((driverIds ?? []).filter(Boolean))]
  if (uniqueIds.length === 0) return { ratingsByDriver: {}, error: null }

  const { data, error } = await supabase
    .from('ratings')
    .select('driver_id, score')
    .in('driver_id', uniqueIds)
  if (error) return { ratingsByDriver: {}, error }

  const totals = {}
  for (const row of data ?? []) {
    const entry = (totals[row.driver_id] ??= { sum: 0, count: 0 })
    entry.sum += Number(row.score) || 0
    entry.count += 1
  }
  const ratingsByDriver = {}
  for (const [driverId, { sum, count }] of Object.entries(totals)) {
    ratingsByDriver[driverId] = { average: sum / count, count }
  }
  return { ratingsByDriver, error: null }
}

/** Fetches the signed-in user's submitted ratings, keyed by ride_id -> score. */
export async function fetchMyRatings(reviewerId) {
  if (!reviewerId) return { ratingsByRide: {}, error: null }
  const { data, error } = await supabase
    .from('ratings')
    .select('ride_id, score')
    .eq('reviewer_id', reviewerId)
  if (error) return { ratingsByRide: {}, error }

  const ratingsByRide = {}
  for (const row of data ?? []) {
    ratingsByRide[row.ride_id] = row.score
  }
  return { ratingsByRide, error: null }
}

/** Inserts a passenger's rating for a completed ride into public.ratings. */
export async function submitRating({ rideId, reviewerId, driverId, score, tags = [], comment = '' }) {
  return supabase.from('ratings').insert({
    ride_id: rideId,
    reviewer_id: reviewerId,
    driver_id: driverId,
    score,
    tags,
    comment: comment.trim() || null,
  })
}

// ---------------------------------------------------------------------------
// Ride Requests ("looking for a ride" tab)
// ---------------------------------------------------------------------------

/** Fetches open ride requests joined with passenger profiles, soonest first. */
export async function fetchRideRequests({ direction } = {}) {
  let query = supabase
    .from('ride_requests')
    .select(`*, passenger:profiles(${PERSON})`)
    .eq('status', 'open')
    .order('departure_time', { ascending: true })
    .limit(FEED_LIMIT)

  if (direction && direction !== 'all') query = query.eq('direction', direction)

  const { data, error } = await query
  if (error) return { requests: [], error }
  return { requests: data ?? [], error: null }
}

/** Inserts a new passenger ride request into public.ride_requests. */
export async function createRideRequest(payload) {
  const { data, error } = await supabase.from('ride_requests').insert(payload).select('id').single()
  return { id: data?.id ?? null, error }
}

/** Cancels a student's own ride request. */
export const cancelRideRequest = (requestId) =>
  supabase.from('ride_requests').update({ status: 'cancelled' }).eq('id', requestId)

// ---------------------------------------------------------------------------
// Real-Time Notifications
// ---------------------------------------------------------------------------

/** Fetches the user's latest 15 notifications, newest first. */
export async function fetchNotifications(userId) {
  if (!userId) return { notifications: [], error: null }
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(15)
  if (error) return { notifications: [], error }
  return { notifications: data ?? [], error: null }
}

export const markNotificationRead = (id) =>
  supabase.from('notifications').update({ is_read: true }).eq('id', id)

export const markAllNotificationsRead = (userId) =>
  supabase.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false)

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

/** The signed-in user's own profile, private columns included. */
export async function fetchMyProfile() {
  const { data, error } = await supabase.rpc('get_my_profile')
  // A user without a profile row gets JSON null back.
  return { profile: data?.id ? data : null, error }
}

/**
 * Saves the signed-in user's profile.
 *
 * `email` is owned by auth.users (set by handle_new_user) and is never sent by
 * the client. There is no .upsert() here because Postgres requires SELECT
 * privilege on every column written by "on conflict do update", which would
 * expose whatsapp_number.
 */
export async function saveMyProfile(userId, values, exists) {
  const row = {
    full_name: values.full_name,
    whatsapp_number: values.whatsapp_number,
    city: values.city,
    university: values.university,
    vehicle_model: values.vehicle_model || null,
    vehicle_color: values.vehicle_color || null,
    vehicle_plate: values.vehicle_plate || null,
  }
  const query = exists
    ? supabase.from('profiles').update(row).eq('id', userId)
    : supabase.from('profiles').insert({ id: userId, ...row })
  const { error } = await query.select('id').single()
  return { error }
}
