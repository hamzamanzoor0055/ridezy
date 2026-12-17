import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Car,
  CircleAlert,
  CircleCheck,
  Clock,
  GraduationCap,
  Home,
  MapPin,
  MessageCircle,
  MessageSquareText,
  Navigation,
  Send,
  Users,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import {
  cancelBooking,
  completeRide,
  fetchDriverRatings,
  fetchMyBookingForRide,
  fetchRide,
  fetchRideStops,
  requestSeats,
  startRide,
} from '@/lib/rides'
import { describeError } from '@/lib/errors'
import {
  BOOKING_LABELS,
  cx,
  DIRECTION_LABELS,
  formatDate,
  formatDateTime,
  formatFare,
  formatTime,
  isPast,
  isRideOpen,
  isRideStartable,
  seatsLabel,
} from '@/lib/format'
import { passengerMessage } from '@/lib/whatsapp'
import { useLoad, usePageTitle } from '@/hooks'
import { RideLocationMap } from '@/components/map/Map'
import PickupPicker from '@/components/map/PickupPicker'
import GoogleMapsButton from '@/components/rides/GoogleMapsButton'
import ShareTripButton from '@/components/rides/ShareTripButton'
import RouteLine from '@/components/rides/RouteLine'
import FemaleOnlyBadge from '@/components/ui/FemaleOnlyBadge'
import DriverRatingBadge from '@/components/ui/DriverRatingBadge'
import VerifiedStudentBadge from '@/components/ui/VerifiedStudentBadge'
import WhatsAppButton from '@/components/ui/WhatsAppButton'
import Avatar from '@/components/ui/Avatar'
import StatusBadge from '@/components/ui/StatusBadge'
import { Stepper, TextField } from '@/components/ui/Field'
import { EmptyState, SkeletonCard, Spinner } from '@/components/ui/States'
import ChatDrawer from '@/components/ChatDrawer'

function Detail({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-tint text-teal-text">
        <Icon size={17} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-ink-faint uppercase">{label}</p>
        <p className="mt-0.5 text-sm font-semibold break-words text-ink">{children}</p>
      </div>
    </div>
  )
}

/**
 * The right-hand card. Its contents follow the viewer's relationship to the
 * ride: driver, prospective passenger, or someone with a pending / accepted
 * request. The WhatsApp number itself only ever arrives through the
 * WhatsAppButton (get_booking_contact RPC) once a booking is accepted.
 */
function BookingPanel({ ride, booking, onAction, onOpenChat, busy, error }) {
  const { user, profile } = useAuth()
  const [seats, setSeats] = useState(1)
  // Optional pickup along the driver's route: a pin on the map plus a short
  // landmark label, saved with the booking once the driver accepts it.
  const [pickup, setPickup] = useState(null)
  const [pickupLabel, setPickupLabel] = useState('')
  // Memoised so typing the label below never re-centres the picker map.
  const pickerCenter = useMemo(() => [ride.pickup_lat, ride.pickup_lng], [ride.pickup_lat, ride.pickup_lng])

  const isDriver = ride.driver_id === user.id
  // Accepted passengers' pins feed the Google Maps waypoints (driver only; RLS scopes the rows).
  const { data: stopData } = useLoad(async () => {
    if (!isDriver) return { stops: [] }
    const { stops } = await fetchRideStops(ride.id)
    return { stops }
  }, [ride.id, isDriver, ride.status])
  const departed = isPast(ride.departure_time)
  const closedBooking = booking && ['rejected', 'cancelled'].includes(booking.status)

  const whatsappMessage = passengerMessage({
    driverName: ride.driver?.full_name || 'driver',
    passengerName: profile?.full_name || 'a Ridezy passenger',
    ride: {
      pickup_area: ride.pickup_area,
      university: ride.university,
      dateText: formatDate(ride.departure_time),
      timeText: formatTime(ride.departure_time),
    },
    seats: seatsLabel(booking?.seats_requested ?? seats),
  })

  const cardClass = 'card p-6'

  if (isDriver) {
    return (
      <section className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-ink">This is your ride</h2>
          <StatusBadge status={ride.status} />
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          Review seat requests and chat with confirmed passengers from My Rides.
        </p>
        {(isRideStartable(ride.status) || ride.status === 'in_progress') && (
          <div className="mt-5 flex flex-col gap-2.5">
            {isRideStartable(ride.status) && (
              <button
                type="button"
                className="btn btn-primary w-full"
                disabled={busy}
                onClick={() => onAction(() => startRide(ride.id), 'Ride started. Drive safe!')}
              >
                {busy ? <Spinner size={15} /> : <Navigation size={16} aria-hidden="true" />}
                Start Ride
              </button>
            )}
            {ride.status === 'in_progress' && (
              <button
                type="button"
                className="btn btn-primary btn-lg w-full"
                disabled={busy}
                onClick={() => onAction(() => completeRide(ride.id), 'Ride completed. Thanks for carpooling!')}
              >
                {busy ? <Spinner size={16} /> : <CircleCheck size={17} aria-hidden="true" />}
                Complete Ride
              </button>
            )}
            <GoogleMapsButton ride={ride} bookings={stopData?.stops ?? []} className="w-full" />
            {ride.status === 'in_progress' && (
              <ShareTripButton ride={ride} driverName={profile?.full_name} className="w-full" />
            )}
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>}
        <Link to="/my-rides" className="btn btn-secondary mt-5 w-full">
          Manage requests
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    )
  }

  // Passengers with a live booking keep their panel (chat, WhatsApp) when full, in progress or completed.
  const keepParticipantPanel =
    ride.status === 'full' || ride.status === 'in_progress' || ride.status === 'completed'
  const participant = booking && (booking.status === 'accepted' || booking.status === 'pending')
  if (!isRideOpen(ride.status) && !(keepParticipantPanel && participant)) {
    const banner = {
      full: ['This ride is full', 'All seats on this ride have been booked.'],
      in_progress: ['This ride is already in progress', 'The driver has started the trip, so new seat requests are closed.'],
      completed: ['This ride has been completed', 'This trip is finished and no longer accepts requests.'],
      expired: ['This ride has expired', 'The departure time has passed without the trip starting.'],
    }[ride.status] ?? ['This ride was cancelled', 'The driver no longer offers this ride.']
    return (
      <section className={cardClass}>
        <StatusBadge status={ride.status} className="mb-2" />
        <h2 className="text-base font-bold text-ink">{banner[0]}</h2>
        <p className="mt-1 text-sm text-ink-soft">{banner[1]}</p>
        <Link to="/rides" className="btn btn-outline mt-5 w-full">
          Back to the ride feed
        </Link>
      </section>
    )
  }

  if (departed && isRideOpen(ride.status)) {
    return (
      <section className={cardClass}>
        <h2 className="text-base font-bold text-ink">This ride has departed</h2>
        <p className="mt-1 text-sm text-ink-soft">
          It left on {formatDateTime(ride.departure_time)}. Check the feed for upcoming rides on this route.
        </p>
        <Link to="/rides" className="btn btn-outline mt-5 w-full">
          Browse the ride feed
        </Link>
      </section>
    )
  }

  // Accepted: the WhatsApp number unlocks via the get_booking_contact() RPC.
  if (booking?.status === 'accepted') {
    return (
      <section className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-ink">Your seat is confirmed</h2>
          <StatusBadge status="accepted" />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          {seatsLabel(booking.seats_requested)} confirmed on this ride. The driver's number is unlocked below
          — say hello before pickup.
        </p>
        <div className="mt-5 space-y-3">
          <button
            type="button"
            className="btn btn-secondary w-full"
            onClick={onOpenChat}
            title={`Chat with ${ride.driver?.full_name || 'the driver'}`}
          >
            <MessageCircle size={16} aria-hidden="true" />
            Chat
          </button>
          <WhatsAppButton bookingId={booking.id} message={whatsappMessage} className="w-full" />
          <GoogleMapsButton
            ride={ride}
            bookings={Number.isFinite(booking.pickup_lat) && Number.isFinite(booking.pickup_lng) ? [booking] : []}
            className="w-full"
          />
          <ShareTripButton ride={ride} className="w-full" />
          {!['in_progress', 'completed', 'cancelled', 'expired'].includes(ride.status) && (
            <button
              type="button"
              className="btn btn-outline w-full"
              disabled={busy}
              onClick={() => onAction(() => cancelBooking(booking.id), 'Booking cancelled. The seats are free again.')}
            >
              {busy && <Spinner size={15} />}
              Cancel booking
            </button>
          )}
        </div>
      </section>
    )
  }

  // Pending: waiting on the driver.
  if (booking?.status === 'pending') {
    return (
      <section className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-ink">Request sent</h2>
          <StatusBadge status="pending" />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          You asked for {seatsLabel(booking.seats_requested)} on {formatDateTime(ride.departure_time)}. We'll
          show the driver's contact here as soon as they confirm.
        </p>
        <div className="mt-5 space-y-3">
          <button
            type="button"
            className="btn btn-secondary w-full"
            onClick={onOpenChat}
            title={`Chat with ${ride.driver?.full_name || 'the driver'}`}
          >
            <MessageCircle size={16} aria-hidden="true" />
            Chat
          </button>
          <button
            type="button"
            className="btn btn-outline w-full"
            disabled={busy}
            onClick={() => onAction(() => cancelBooking(booking.id), 'Request cancelled.')}
          >
            {busy && <Spinner size={15} />}
            Cancel request
          </button>
        </div>
      </section>
    )
  }

  // Ride full (and the viewer has no confirmed seat).
  if (ride.available_seats === 0) {
    return (
      <section className={cardClass}>
        <h2 className="text-base font-bold text-ink">Ride full</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Every seat is taken. Similar rides may be posted for other times — check the feed.
        </p>
        <Link to="/rides" className="btn btn-outline mt-5 w-full">
          Browse the ride feed
        </Link>
      </section>
    )
  }

  // No live request (or a rejected / cancelled one that can be re-requested).
  return (
    <section className={cardClass}>
      <h2 className="text-base font-bold text-ink">Request a seat</h2>
      {closedBooking && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-elevated px-3.5 py-2.5">
          <p className="text-xs font-medium text-ink-soft">
            Your earlier request was {BOOKING_LABELS[booking.status].toLowerCase()}.
          </p>
          <StatusBadge status={booking.status} />
        </div>
      )}

      <div className="mt-5 flex items-center justify-between gap-4">
        <div>
          <p className="label mb-1">Seats</p>
          <Stepper
            ariaLabel="Seats to request"
            value={seats}
            min={1}
            max={ride.available_seats}
            onChange={setSeats}
          />
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Total</p>
          <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
            {ride.fare_per_seat > 0 ? formatFare(ride.fare_per_seat * seats) : 'Free'}
          </p>
        </div>
      </div>

      {/* Optional: where along the route the passenger will wait. */}
      <div className="mt-5 border-t border-line pt-5">
        <p className="text-sm font-bold text-ink">Your Pickup Point</p>
        <p className="mb-3 text-xs text-ink-soft">Where should the driver pick you up?</p>
        <PickupPicker
          label="Search a place or landmark"
          optional
          placeholder="e.g. G-11 Markaz"
          hint="A short label the driver will see on the route."
          text={pickupLabel}
          onTextChange={(text) => setPickupLabel(text.slice(0, 80))}
          pin={pickup}
          onPinChange={setPickup}
          center={pickerCenter}
          zoom={14}
          pinLabel="Your pickup point"
          mapClassName="h-[260px]"
          mapHint="Search, use My Location, or click the map to drop your own pin — ideally somewhere along the driver's way."
        />
      </div>

      <button
        type="button"
        className="btn btn-primary mt-5 w-full"
        disabled={busy}
        onClick={() =>
          onAction(
            () =>
              requestSeats({
                rideId: ride.id,
                userId: user.id,
                seats,
                previousBooking: booking,
                pickup: pickup ? { lat: pickup.lat, lng: pickup.lng, label: pickupLabel } : null,
              }),
            'Request sent — the driver will confirm shortly.',
          )
        }
      >
        {busy ? <Spinner size={16} /> : <Send size={16} aria-hidden="true" />}
        Request {seatsLabel(seats)}
      </button>

      <p className="mt-3 text-center text-xs text-ink-faint">
        The driver's WhatsApp unlocks only once they accept your request.
      </p>
    </section>
  )
}

export default function RideDetailsPage() {
  const { id } = useParams()
  const { user, profile } = useAuth()
  const toast = useToast()
  usePageTitle('Ride Details')

  const [busy, setBusy] = useState(false)
  const [panelError, setPanelError] = useState(null)
  const [chatOpen, setChatOpen] = useState(false)

  useEffect(() => {
    setChatOpen(false)
  }, [id])

  const { data, loading, error, reload } = useLoad(async () => {
    const { ride, error } = await fetchRide(id)
    if (error) throw error
    if (!ride) return { ride: null, booking: null }
    const [{ booking, error: bookingError }, { ratingsByDriver }] = await Promise.all([
      fetchMyBookingForRide(id, user.id),
      fetchDriverRatings([ride.driver_id]),
    ])
    if (bookingError) throw bookingError
    return { ride, booking, driverRating: ratingsByDriver[ride.driver_id] ?? null }
  }, [id, user?.id])

  const ride = data?.ride ?? null
  const booking = data?.booking ?? null
  const driverRating = data?.driverRating ?? null

  const runAction = async (fn, successMessage) => {
    setBusy(true)
    setPanelError(null)
    const { error } = await fn()
    setBusy(false)
    if (error) {
      setPanelError(describeError(error, 'That did not go through. Please try again.'))
      return
    }
    if (successMessage) toast.show(successMessage, 'success')
    reload()
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/rides" className="btn btn-ghost btn-sm -ml-2">
        <ArrowLeft size={15} aria-hidden="true" />
        Back to ride feed
      </Link>

      {loading ? (
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <div className="skeleton h-[300px] rounded-2xl sm:h-[360px]" />
            <SkeletonCard />
          </div>
          <div>
            <SkeletonCard />
          </div>
        </div>
      ) : error ? (
        <div role="alert" className="card mt-4 p-6">
          <p className="flex items-start gap-2 text-sm font-medium text-rose-700 dark:text-rose-400">
            <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {describeError(error, 'Could not load this ride.')}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="btn btn-outline" onClick={reload}>
              Try again
            </button>
            <Link to="/rides" className="btn btn-ghost">
              Back to ride feed
            </Link>
          </div>
        </div>
      ) : !ride ? (
        <EmptyState
          className="mt-6"
          title="Ride not found"
          description="This ride may have been cancelled by its driver, or the link is out of date."
          action={
            <Link to="/rides" className="btn btn-primary">
              Browse the ride feed
            </Link>
          }
        />
      ) : (
        <>
        {!isRideOpen(ride.status) && (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-elevated px-4 py-3 text-sm font-semibold text-ink"
          >
            <StatusBadge status={ride.status} />
            {
              {
                full: 'All seats on this ride are currently booked.',
                in_progress: 'This ride is already in progress.',
                completed: 'This ride has been completed.',
                expired: 'This ride has expired.',
              }[ride.status] ?? 'This ride has been cancelled.'
            }
          </div>
        )}
        <div className="mt-4 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Map preview + trip details */}
          <div className="min-w-0 space-y-6">
            <RideLocationMap ride={ride} className="h-[300px] sm:h-[360px]" />

            <section className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-lg font-extrabold text-ink">
                  {ride.pickup_area} {ride.direction === 'from_uni' ? '←' : '→'} {ride.university}
                </h1>
                <div className="flex shrink-0 items-center gap-2">
                  {ride.gender_preference === 'female_only' && <FemaleOnlyBadge />}
                  <span className="chip">
                    {ride.direction === 'from_uni' ? <Home size={13} aria-hidden="true" /> : <GraduationCap size={13} aria-hidden="true" />}
                    {DIRECTION_LABELS[ride.direction]}
                  </span>
                </div>
              </div>

              <RouteLine ride={ride} className="mt-4" />

              <div className="mt-6 grid gap-x-6 gap-y-5 border-t border-line pt-5 sm:grid-cols-2">
                <Detail icon={CalendarDays} label="Departure">
                  {formatDateTime(ride.departure_time)}
                </Detail>
                <Detail icon={MapPin} label="City">
                  {ride.city}
                </Detail>
                <Detail icon={Users} label="Seats left">
                  {seatsLabel(ride.available_seats)} of {ride.total_seats}
                </Detail>
                <Detail icon={Wallet} label="Fare per seat">
                  {ride.fare_per_seat > 0 ? formatFare(ride.fare_per_seat) : 'Free'}
                </Detail>
                <Detail icon={Car} label="Vehicle">
                  {[ride.vehicle_model, ride.vehicle_color, ride.vehicle_plate].filter(Boolean).join(' · ')}
                </Detail>
                <Detail icon={Clock} label="Posted">
                  {ride.created_at ? formatDate(ride.created_at) : '—'}
                </Detail>
              </div>

              {ride.notes && (
                <div className="mt-6 rounded-xl border border-line bg-elevated/60 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-ink-faint uppercase">
                    <MessageSquareText size={13} aria-hidden="true" />
                    Driver notes
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-ink-soft">{ride.notes}</p>
                </div>
              )}
            </section>
          </div>

          {/* Booking panel + driver summary */}
          <div className="space-y-6">
            <BookingPanel
              ride={ride}
              booking={booking}
              onAction={runAction}
              onOpenChat={() => setChatOpen(true)}
              busy={busy}
            />

            {panelError && (
              <p
                role="alert"
                className={cx(
                  'flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5',
                  'text-sm font-medium text-rose-700 dark:text-rose-400',
                )}
              >
                <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                {panelError}
              </p>
            )}

            <section className="card p-6">
              <h2 className="text-sm font-bold tracking-wide text-ink-faint uppercase">Driver</h2>
              <div className="mt-4 flex items-center gap-3.5">
                <Avatar
                  src={ride.driver?.avatar_url}
                  name={ride.driver?.full_name}
                  size={48}
                  className="ring-line"
                />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-ink">
                    <span className="truncate">{ride.driver?.full_name || 'Driver'}</span>
                    <VerifiedStudentBadge verified={Boolean(ride.driver?.is_edu_verified)} size={15} />
                    <DriverRatingBadge rating={driverRating} />
                  </p>
                  <p className="truncate text-xs text-ink-faint">{ride.driver?.university}</p>
                </div>
              </div>
              {ride.driver_id !== user.id && (
                <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-ink-faint">
                  Contact numbers stay private until a booking is accepted — then the chat unlocks right here.
                </p>
              )}
            </section>
          </div>
        </div>
        </>
      )}
      {chatOpen && booking && (booking.status === 'pending' || booking.status === 'accepted') && (
        <ChatDrawer
          bookingId={booking.id}
          currentUserId={user.id}
          otherUserName={ride?.driver?.full_name || 'Driver'}
          onClose={() => setChatOpen(false)}
        />
      )}
    </div>
  )
}
