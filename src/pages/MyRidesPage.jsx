import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Car,
  Check,
  ChevronDown,
  CircleCheck,
  Compass,
  History,
  Leaf,
  MapPin,
  MessageCircle,
  Navigation,
  Plus,
  Star,
  Trash2,
  UserX,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import {
  acceptBooking,
  cancelBooking,
  cancelRide,
  completeRide,
  deleteRide,
  fetchMyBookings,
  fetchMyPostedRides,
  fetchMyRatings,
  markNoShow,
  rejectBooking,
  startRide,
} from '@/lib/rides'
import { describeError } from '@/lib/errors'
import {
  BOOKING_LABELS,
  DIRECTION_LABELS,
  formatDate,
  formatDateTime,
  formatFare,
  formatTime,
  isRideOpen,
  isRideStartable,
  relativeDay,
  seatsLabel,
} from '@/lib/format'
import { driverMessage, passengerMessage } from '@/lib/whatsapp'
import { useLoad, usePageTitle } from '@/hooks'
import { computeCommuterStats } from '@/lib/stats'
import { RideLocationMap } from '@/components/map/Map'
import GoogleMapsButton from '@/components/rides/GoogleMapsButton'
import RatingModal from '@/components/rides/RatingModal'
import ShareTripButton from '@/components/rides/ShareTripButton'
import RouteLine from '@/components/rides/RouteLine'
import WhatsAppButton from '@/components/ui/WhatsAppButton'
import Avatar from '@/components/ui/Avatar'
import SegmentedControl from '@/components/ui/SegmentedControl'
import StatusBadge from '@/components/ui/StatusBadge'
import VerifiedStudentBadge from '@/components/ui/VerifiedStudentBadge'
import { ConfirmDialog } from '@/components/ui/Modal'
import { EmptyState, ErrorState, SkeletonCard, Spinner } from '@/components/ui/States'
import ChatDrawer from '@/components/ChatDrawer'

const TAB_OPTIONS = [
  { value: 'booked', label: 'Booked Rides', icon: Calendar },
  { value: 'posted', label: 'Posted Rides', icon: Car },
]

/** { pickup_area, university, dateText, timeText } for the WhatsApp messages. */
function rideSummary(ride) {
  return {
    pickup_area: ride.pickup_area,
    university: ride.university,
    dateText: formatDate(ride.departure_time),
    timeText: formatTime(ride.departure_time),
  }
}

function Meta({ children }) {
  return <span className="text-xs font-semibold text-ink-soft">{children}</span>
}

/* ------------------------------------------------------------------ */
/* Tab 1 — Booked Rides (passenger)                                    */
/* ------------------------------------------------------------------ */

function BookedCard({ booking, ratingScore, onCancel, onChat, onRate, busy }) {
  const { profile } = useAuth()
  const ride = booking.ride
  const driver = ride?.driver
  const canShare =
    booking.status === 'accepted' && ride && (isRideStartable(ride.status) || ride.status === 'in_progress')
  const canRate = booking.status === 'accepted' && ride?.status === 'completed'

  const message = passengerMessage({
    driverName: driver?.full_name || 'driver',
    passengerName: profile?.full_name || 'a Ridezy passenger',
    ride: rideSummary(ride),
    seats: seatsLabel(booking.seats_requested),
  })

  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar src={driver?.avatar_url} name={driver?.full_name} size={42} className="ring-line" />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <span className="truncate">{driver?.full_name || 'Driver'}</span>
              <VerifiedStudentBadge verified={Boolean(driver?.is_edu_verified)} size={14} />
            </p>
            <p className="truncate text-xs text-ink-faint">{driver?.university || 'University'}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {ride?.status && <StatusBadge status={ride.status} label={`Ride: ${BOOKING_LABELS[ride.status]}`} />}
          <StatusBadge status={booking.status} />
        </div>
      </div>

      {ride && <RouteLine ride={ride} className="mt-4" />}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-4 text-xs font-semibold text-ink-soft">
        <Meta>
          {ride ? `${relativeDay(ride.departure_time)} · ${formatDateTime(ride.departure_time)}` : '—'}
        </Meta>
        <Meta>Requested {seatsLabel(booking.seats_requested)}</Meta>
        {ride && <Meta>{DIRECTION_LABELS[ride.direction]}</Meta>}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {(booking.status === 'pending' || booking.status === 'accepted') && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onChat}
            title={`Chat with ${driver?.full_name || 'the driver'}`}
          >
            <MessageCircle size={14} aria-hidden="true" />
            Chat
          </button>
        )}
        {booking.status === 'accepted' && ride && (
          <WhatsAppButton bookingId={booking.id} message={message} size="sm" />
        )}
        {canShare && (
          <GoogleMapsButton
            ride={ride}
            bookings={Number.isFinite(booking.pickup_lat) && Number.isFinite(booking.pickup_lng) ? [booking] : []}
            size="sm"
          />
        )}
        {canShare && <ShareTripButton ride={ride} size="sm" />}
        {canRate &&
          (ratingScore ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-1 text-xs font-bold text-amber-600 ring-1 ring-inset ring-amber-500/25 tabular-nums dark:text-amber-400">
              Rated <Star size={12} className="fill-current" aria-hidden="true" /> {ratingScore}
            </span>
          ) : (
            <button
              type="button"
              onClick={onRate}
              className="btn btn-outline btn-sm border-amber-500/35 text-amber-600 hover:border-amber-400 hover:text-amber-500 dark:text-amber-400"
            >
              <Star size={14} className="fill-current" aria-hidden="true" />
              Rate Driver
            </button>
          ))}
        {(booking.status === 'pending' || booking.status === 'accepted') && isRideStartable(ride?.status) && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={busy}
            onClick={onCancel}
            title={booking.status === 'accepted' ? 'Cancel your confirmed booking' : 'Cancel this request'}
          >
            {busy && <Spinner size={13} />}
            {booking.status === 'accepted' ? 'Cancel booking' : 'Cancel request'}
          </button>
        )}
        {ride && (
          <Link to={`/rides/${ride.id}`} className="btn btn-ghost btn-sm ml-auto">
            View ride
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------ */
/* Tab 2 — Posted Rides (driver)                                       */
/* ------------------------------------------------------------------ */

function RequestRow({
  booking,
  ride,
  driverName,
  onAccept,
  onReject,
  onNoShow,
  onChat,
  onViewPickup,
  acceptBusy,
  rejectBusy,
  noShowBusy,
}) {
  const passenger = booking.passenger
  const hasPin = Number.isFinite(booking.pickup_lat) && Number.isFinite(booking.pickup_lng)
  const rideOpen = isRideOpen(ride.status)

  const message = driverMessage({
    driverName,
    passengerName: passenger?.full_name || 'there',
    ride: rideSummary(ride),
    seats: seatsLabel(booking.seats_requested),
  })

  return (
    <li className="rounded-xl border border-line bg-elevated/50 p-3.5">
      <div className="flex flex-wrap items-start gap-3">
        <Avatar src={passenger?.avatar_url} name={passenger?.full_name} size={40} className="ring-line" />
        <div className="min-w-0 flex-1 basis-40">
          <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
            <span className="truncate">{passenger?.full_name || 'Passenger'}</span>
            <VerifiedStudentBadge verified={Boolean(passenger?.is_edu_verified)} size={14} />
          </p>
          <p className="truncate text-xs text-ink-faint">
            {[passenger?.university, passenger?.city].filter(Boolean).join(' · ') || 'Student'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="chip">
            <Users size={12} aria-hidden="true" />
            {seatsLabel(booking.seats_requested)}
          </span>
          <StatusBadge status={booking.status} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
        <span className="flex min-w-0 items-center gap-1.5 font-semibold text-ink-soft">
          <MapPin size={14} className="shrink-0 text-teal-text" aria-hidden="true" />
          <span className="truncate">
            {booking.pickup_label || (hasPin ? 'Pin dropped on the map' : 'No pickup location given')}
          </span>
        </span>
        {hasPin && (
          <button
            type="button"
            onClick={onViewPickup}
            className="font-bold text-teal-text hover:underline"
          >
            View Pickup on Map
          </button>
        )}
      </div>

      {booking.status === 'pending' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={acceptBusy || rejectBusy || !rideOpen}
            onClick={onAccept}
            title="Accept this request and lock in the seats"
          >
            {acceptBusy ? <Spinner size={13} /> : <Check size={14} aria-hidden="true" />}
            Accept
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={acceptBusy || rejectBusy}
            onClick={onReject}
            title="Decline this request"
          >
            {rejectBusy ? <Spinner size={13} /> : <X size={14} aria-hidden="true" />}
            Reject
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm ml-auto"
            onClick={onChat}
            title={`Chat with ${passenger?.full_name || 'this passenger'}`}
          >
            <MessageCircle size={14} aria-hidden="true" />
            Chat
          </button>
        </div>
      )}
      {booking.status === 'accepted' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onChat}
            title={`Chat with ${passenger?.full_name || 'this passenger'}`}
          >
            <MessageCircle size={14} aria-hidden="true" />
            Chat
          </button>
          <WhatsAppButton bookingId={booking.id} message={message} size="sm" />
          {ride.status === 'in_progress' && (
            <button
              type="button"
              onClick={onNoShow}
              disabled={noShowBusy}
              title="Mark passenger as no-show"
              className="btn btn-outline btn-sm ml-auto text-rose-600 dark:text-rose-400"
            >
              {noShowBusy ? <Spinner size={13} /> : <UserX size={14} aria-hidden="true" />}
              No-show
            </button>
          )}
        </div>
      )}
    </li>
  )
}

function PostedCard({
  ride,
  requests,
  driverName,
  onCancelRide,
  onDeleteRide,
  onStartRide,
  onCompleteRide,
  onBookingAction,
  onChat,
  busyKey,
}) {
  const [focus, setFocus] = useState(null)
  const mapRef = useRef(null)
  const startable = isRideStartable(ride.status)
  const inProgress = ride.status === 'in_progress'
  const viewPickup = (booking) => {
    setFocus({
      lat: booking.pickup_lat,
      lng: booking.pickup_lng,
      name: booking.passenger?.full_name,
      label: booking.pickup_label,
      id: `:${Date.now()}`,
    })
    setTimeout(() => mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }
  const pendingCount = requests.filter((r) => r.status === 'pending').length
  const hasAccepted = requests.some((r) => r.status === 'accepted')
  const canDelete = (ride.status === 'open' || ride.status === 'cancelled') && !hasAccepted
  // Accepted passengers who dropped a pickup pin — the stops the route bends
  // through on the map below.
  const stops = useMemo(
    () =>
      requests.filter(
        (r) => r.status === 'accepted' && Number.isFinite(r.pickup_lat) && Number.isFinite(r.pickup_lng),
      ),
    [requests],
  )

  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <span className="chip shrink-0">
          <Users size={13} aria-hidden="true" />
          {seatsLabel(ride.available_seats)} of {ride.total_seats} left
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <span className="chip">{formatFare(ride.fare_per_seat)} / seat</span>
          <StatusBadge status={ride.status} />
        </div>
      </div>

      <RouteLine ride={ride} className="mt-4" />

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-4 text-xs font-semibold text-ink-soft">
        <Meta>
          {relativeDay(ride.departure_time)} · {formatDateTime(ride.departure_time)}
        </Meta>
        <Meta>{DIRECTION_LABELS[ride.direction]}</Meta>
        <Meta>{ride.city}</Meta>
      </div>

      {(stops.length > 0 || focus) && (
        <div ref={mapRef} className="mt-4">
          <RideLocationMap ride={ride} stops={stops} focus={focus} className="h-[280px]" />
          <p className="hint">
            {stops.length === 1
              ? 'Your route bends through 1 accepted passenger stop.'
              : `Your route bends through ${stops.length} accepted passenger stops.`}
          </p>
        </div>
      )}

      {/* Primary actions first; secondary / destructive ones sit quieter below. */}
      {(startable || inProgress) && (
        <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:flex-wrap">
          {startable && (
            <button
              type="button"
              className="btn btn-primary w-full sm:w-auto"
              disabled={busyKey === `start:${ride.id}`}
              onClick={onStartRide}
            >
              {busyKey === `start:${ride.id}` ? <Spinner size={15} /> : <Navigation size={16} aria-hidden="true" />}
              Start Ride
            </button>
          )}
          {inProgress && (
            <button
              type="button"
              className="btn btn-primary btn-lg w-full sm:w-auto"
              disabled={busyKey === `complete:${ride.id}`}
              onClick={onCompleteRide}
            >
              {busyKey === `complete:${ride.id}` ? <Spinner size={16} /> : <CircleCheck size={17} aria-hidden="true" />}
              Complete Ride
            </button>
          )}
          <GoogleMapsButton ride={ride} bookings={stops} className="w-full sm:w-auto" />
          {inProgress && <ShareTripButton ride={ride} driverName={driverName} className="w-full sm:w-auto" />}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <Link to={`/rides/${ride.id}`} className="btn btn-ghost btn-sm -ml-2">
          View ride
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
        {startable && (
          <button
            type="button"
            className="btn btn-outline btn-sm text-rose-600 dark:text-rose-400"
            onClick={onCancelRide}
          >
            Cancel ride
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            className="btn btn-ghost btn-sm ml-auto text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
            onClick={onDeleteRide}
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </button>
        )}
      </div>

      {/* Incoming seat requests */}
      <div className="mt-4 border-t border-line pt-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
          Incoming requests
          {pendingCount > 0 && (
            <span className="rounded-full bg-accent-tint px-2 py-0.5 text-xs font-bold text-teal-text">
              {pendingCount} waiting
            </span>
          )}
        </h3>
        {requests.length === 0 ? (
          <p className="mt-3 text-sm text-ink-faint">
            No requests yet — passengers will appear here as they ask for seats.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {requests.map((booking) => (
              <RequestRow
                key={booking.id}
                booking={booking}
                ride={ride}
                driverName={driverName}
                onAccept={() => onBookingAction('accept', booking)}
                onReject={() => onBookingAction('reject', booking)}
                onNoShow={() => onBookingAction('no_show', booking)}
                onChat={() => onChat(booking)}
                onViewPickup={() => viewPickup(booking)}
                acceptBusy={busyKey === `accept:${booking.id}`}
                rejectBusy={busyKey === `reject:${booking.id}`}
                noShowBusy={busyKey === `no_show:${booking.id}`}
              />
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------ */

const ACTIVE_RIDE_STATUSES = new Set(['open', 'full', 'in_progress'])
const ACTIVE_BOOKING_STATUSES = new Set(['pending', 'accepted'])

const isActiveRide = (ride) => Boolean(ride && ACTIVE_RIDE_STATUSES.has(ride.status))
const isActiveBooking = (booking) =>
  Boolean(booking && ACTIVE_BOOKING_STATUSES.has(booking.status) && isActiveRide(booking.ride))

function SectionHeader({ title, count, accent = false }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-xs font-bold tracking-wider text-ink-soft uppercase">
        <span>{title}</span>
        <span
          className={
            accent
              ? 'rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-bold text-emerald-600 ring-1 ring-inset ring-emerald-500/25 tabular-nums dark:text-emerald-400'
              : 'rounded-full bg-elevated px-2 py-0.5 text-[11px] font-bold text-ink-soft ring-1 ring-inset ring-line tabular-nums'
          }
        >
          {count}
        </span>
      </h2>
    </div>
  )
}

function PastRidesSection({ title = 'Past / Closed Rides', count, unratedCount = 0, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  if (count === 0) return null

  return (
    <section aria-label={title} className="pt-2">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left transition-colors hover:bg-elevated/60 dark:border-white/[0.08] dark:bg-[#121215]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-elevated text-ink-soft">
            <History size={15} aria-hidden="true" />
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-ink">{title}</span>
            <span className="rounded-full bg-elevated px-2.5 py-0.5 text-xs font-bold text-ink-soft ring-1 ring-inset ring-line tabular-nums">
              {count}
            </span>
            {unratedCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[11px] font-bold text-amber-600 ring-1 ring-inset ring-amber-500/25 tabular-nums dark:text-amber-400">
                <Star size={11} className="fill-current" aria-hidden="true" />
                {unratedCount} to rate
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          size={17}
          aria-hidden="true"
          className={`shrink-0 text-ink-faint transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && <div className="mt-3 space-y-4 opacity-95">{children}</div>}
    </section>
  )
}

function StatCard({ icon: Icon, label, value, sub, accentClass }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-3 shadow-card sm:p-4 dark:border-white/[0.08] dark:bg-[#121215]">
      <div className="flex items-center gap-2.5 sm:gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-10 sm:w-10 ${accentClass}`}>
          <Icon size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-ink-faint sm:text-xs">{label}</p>
          <p className="mt-0.5 truncate text-lg font-extrabold tracking-tight text-ink tabular-nums sm:text-xl">{value}</p>
          {sub && <p className="hidden truncate text-[11px] text-ink-soft sm:block">{sub}</p>}
        </div>
      </div>
    </div>
  )
}

export default function MyRidesPage() {
  const { user, profile } = useAuth()
  const toast = useToast()
  usePageTitle('My Rides')

  const [tab, setTab] = useState('booked')
  const [searchParams, setSearchParams] = useSearchParams()
  const [busyKey, setBusyKey] = useState(null)
  // { title, message, confirmLabel, run, successMessage } | null
  const [confirm, setConfirm] = useState(null)
  const [confirmBusy, setConfirmBusy] = useState(false)
  // { bookingId, otherUserName } | null
  const [activeChat, setActiveChat] = useState(null)
  // Booking currently open in the Rate Driver modal, plus optimistic scores keyed by ride_id.
  const [ratingBooking, setRatingBooking] = useState(null)
  const [submittedRatings, setSubmittedRatings] = useState({})

  const { data, loading, error, reload } = useLoad(async () => {
    const [booked, posted, myRatings] = await Promise.all([
      fetchMyBookings(user.id),
      fetchMyPostedRides(user.id),
      fetchMyRatings(user.id),
    ])
    if (booked.error) throw booked.error
    if (posted.error) throw posted.error
    return {
      bookings: booked.bookings,
      rides: posted.rides,
      requestsByRide: posted.requestsByRide,
      ratingsByRide: myRatings.ratingsByRide ?? {},
    }
  }, [user?.id])

  const bookings = data?.bookings ?? []
  const rides = data?.rides ?? []
  const { activeBookings, pastBookings } = useMemo(() => {
    const active = []
    const past = []
    for (const b of bookings) {
      if (isActiveBooking(b)) active.push(b)
      else past.push(b)
    }
    return { activeBookings: active, pastBookings: past }
  }, [bookings])

  const { activeRides, pastRides } = useMemo(() => {
    const active = []
    const past = []
    for (const r of rides) {
      if (isActiveRide(r)) active.push(r)
      else past.push(r)
    }
    return { activeRides: active, pastRides: past }
  }, [rides])

  const requestsByRide = data?.requestsByRide ?? {}
  const ratingsByRide = useMemo(
    () => ({ ...(data?.ratingsByRide ?? {}), ...submittedRatings }),
    [data?.ratingsByRide, submittedRatings],
  )
  const unratedPastCount = useMemo(
    () =>
      pastBookings.filter(
        (b) => b.status === 'accepted' && b.ride?.status === 'completed' && !ratingsByRide[b.ride.id],
      ).length,
    [pastBookings, ratingsByRide],
  )
  const driverName = profile?.full_name || 'me'

  // Deep-links from notifications:
  //   /my-rides?openChat=<bookingId> -> open ChatDrawer
  //   /my-rides?rateRide=<rideId>    -> open RatingModal for that completed ride
  useEffect(() => {
    if (loading || !data) return
    const openChatId = searchParams.get('openChat')
    const rateRideId = searchParams.get('rateRide')
    if (!openChatId && !rateRideId) return

    if (openChatId) {
      const bookedMatch = bookings.find((b) => String(b.id) === openChatId)
      if (bookedMatch) {
        setTab('booked')
        setActiveChat({
          bookingId: bookedMatch.id,
          otherUserName: bookedMatch.ride?.driver?.full_name || 'Driver',
        })
      } else {
        const allRequests = Object.values(requestsByRide).flat()
        const requestMatch = allRequests.find((req) => String(req.id) === openChatId)
        if (requestMatch) {
          setTab('posted')
          setActiveChat({
            bookingId: requestMatch.id,
            otherUserName: requestMatch.passenger?.full_name || 'Passenger',
          })
        }
      }
    }

    if (rateRideId) {
      const rateMatch = bookings.find(
        (b) =>
          String(b.ride?.id) === rateRideId &&
          b.status === 'accepted' &&
          b.ride?.status === 'completed' &&
          !ratingsByRide[b.ride.id],
      )
      setTab('booked')
      if (rateMatch) setRatingBooking(rateMatch)
    }

    const next = new URLSearchParams(searchParams)
    next.delete('openChat')
    next.delete('rateRide')
    setSearchParams(next, { replace: true })
  }, [loading, data, bookings, requestsByRide, ratingsByRide, searchParams, setSearchParams])

  // Live commuter stats across completed rides, split into Earned (driver) and Spent (passenger).
  const stats = useMemo(
    () => computeCommuterStats({ rides, bookings, requestsByRide }),
    [rides, bookings, requestsByRide],
  )

  /** Quick actions (accept / reject): inline busy state, toast + refresh. */
  const runAction = async (key, fn, successMessage) => {
    setBusyKey(key)
    const { error } = await fn()
    setBusyKey(null)
    if (error) {
      toast.show(describeError(error, 'That did not go through. Please try again.'), 'error')
      return
    }
    if (successMessage) toast.show(successMessage, 'success')
    reload()
  }

  const handleBookingAction = (action, booking) => {
    const passengerName = booking.passenger?.full_name || 'this passenger'
    if (action === 'accept') {
      runAction(
        `accept:${booking.id}`,
        () => acceptBooking(booking.id),
        `Accepted — ${seatsLabel(booking.seats_requested)} locked in for ${passengerName}.`,
      )
    } else if (action === 'no_show') {
      setConfirm({
        title: 'Mark passenger as no-show?',
        message: `Mark ${passengerName} as a no-show for this ride? They will be notified.`,
        confirmLabel: 'Mark no-show',
        run: () => markNoShow(booking.id),
        successMessage: `${passengerName} marked as no-show.`,
      })
    } else {
      runAction(`reject:${booking.id}`, () => rejectBooking(booking.id), `Request from ${passengerName} rejected.`)
    }
  }

  const handleCancelBooking = (booking) => {
    const isConfirmed = booking.status === 'accepted'
    if (isConfirmed) {
      setConfirm({
        title: 'Cancel this booking?',
        message: `Your confirmed ${seatsLabel(booking.seats_requested)} on "${booking.ride?.pickup_area}" will be released back to the ride.`,
        confirmLabel: 'Cancel booking',
        run: () => cancelBooking(booking.id),
        successMessage: 'Booking cancelled. The seats are free again.',
      })
      return
    }
    runAction(`cancel:${booking.id}`, () => cancelBooking(booking.id), 'Request cancelled.')
  }

  const handleCancelRide = (ride) => {
    setConfirm({
      title: 'Cancel this ride?',
      message: `"${ride.pickup_area}" on ${formatDateTime(ride.departure_time)} will be hidden from the feed, and any pending or confirmed passengers will be notified.`,
      confirmLabel: 'Cancel ride',
      run: () => cancelRide(ride.id),
      successMessage: 'Ride cancelled.',
    })
  }

  const handleStartRide = (ride) =>
    runAction(`start:${ride.id}`, () => startRide(ride.id), 'Ride started. Drive safe!')

  const handleCompleteRide = (ride) =>
    runAction(`complete:${ride.id}`, () => completeRide(ride.id), 'Ride completed. Thanks for carpooling!')

  const handleDeleteRide = (ride) => {
    setConfirm({
      title: 'Delete this ride?',
      message: `Deleting "${ride.pickup_area}" permanently removes it along with every seat request on it. Cancel the ride instead if you only want to hide it.`,
      confirmLabel: 'Delete ride',
      run: () => deleteRide(ride.id),
      successMessage: 'Ride deleted.',
    })
  }

  const handleConfirm = async () => {
    if (!confirm) return
    setConfirmBusy(true)
    const { error } = await confirm.run()
    setConfirmBusy(false)
    setConfirm(null)
    if (error) {
      toast.show(describeError(error, 'That did not go through. Please try again.'), 'error')
      return
    }
    if (confirm.successMessage) toast.show(confirm.successMessage, 'success')
    reload()
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">My Rides</h1>
      <p className="mt-1 text-sm text-ink-soft">Your seat requests and the rides you've published.</p>

      {/* Commuter Stats Dashboard (moves to Profile in Phase 4) */}
      <section aria-label="Commuter stats" className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={CircleCheck}
          label="Rides Completed"
          value={stats.totalTrips}
          sub="Driver & passenger trips"
          accentClass="bg-accent-tint text-teal-text"
        />
        <StatCard
          icon={ArrowDownLeft}
          label="Earned (Driver)"
          value={`Rs. ${stats.earnedRupees.toLocaleString()}`}
          sub="From completed drives"
          accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          icon={ArrowUpRight}
          label="Spent (Passenger)"
          value={`Rs. ${stats.spentRupees.toLocaleString()}`}
          sub="Across completed rides"
          accentClass="bg-amber-500/12 text-amber-600 dark:text-amber-400"
        />
        <StatCard
          icon={Leaf}
          label="Est. CO₂ Saved"
          value={`${stats.totalCo2Kg} kg`}
          sub="Carpooling impact"
          accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
        />
      </section>

      <div className="mt-6">
        <SegmentedControl
          label="My Rides tabs"
          options={TAB_OPTIONS.map((option) => ({
            ...option,
            count: option.value === 'booked' ? bookings.length : rides.length,
          }))}
          value={tab}
          onChange={setTab}
          stretch
        />
      </div>

      <div className="mt-5 space-y-4">
        {error ? (
          <ErrorState message={describeError(error, 'Could not load your rides.')} onRetry={reload} />
        ) : loading ? (
          [0, 1].map((i) => <SkeletonCard key={i} />)
        ) : tab === 'booked' ? (
          bookings.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No booked rides yet"
              description="Browse the ride feed and request a seat on a ride that matches your schedule."
              action={
                <Link to="/rides" className="btn btn-primary">
                  Browse the ride feed
                </Link>
              }
            />
          ) : (
            <div className="space-y-6">
              <section aria-label="Active and upcoming booked rides" className="space-y-3">
                <SectionHeader title="Active / Upcoming" count={activeBookings.length} accent={activeBookings.length > 0} />
                {activeBookings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-5 py-6 text-center dark:border-white/[0.08] dark:bg-[#121215]/60">
                    <p className="text-sm font-semibold text-ink-soft">No active or upcoming bookings right now.</p>
                    <Link to="/rides" className="btn btn-secondary btn-sm mt-3">
                      Browse the ride feed
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activeBookings.map((booking) => (
                      <BookedCard
                        key={booking.id}
                        booking={booking}
                        ratingScore={booking.ride?.id ? ratingsByRide[booking.ride.id] : null}
                        onCancel={() => handleCancelBooking(booking)}
                        onChat={() =>
                          setActiveChat({
                            bookingId: booking.id,
                            otherUserName: booking.ride?.driver?.full_name || 'Driver',
                          })
                        }
                        onRate={() => setRatingBooking(booking)}
                        busy={busyKey === `cancel:${booking.id}`}
                      />
                    ))}
                  </div>
                )}
              </section>

              <PastRidesSection
                title="Past / Closed Rides"
                count={pastBookings.length}
                unratedCount={unratedPastCount}
              >
                {pastBookings.map((booking) => (
                  <BookedCard
                    key={booking.id}
                    booking={booking}
                    ratingScore={booking.ride?.id ? ratingsByRide[booking.ride.id] : null}
                    onCancel={() => handleCancelBooking(booking)}
                    onChat={() =>
                      setActiveChat({
                        bookingId: booking.id,
                        otherUserName: booking.ride?.driver?.full_name || 'Driver',
                      })
                    }
                    onRate={() => setRatingBooking(booking)}
                    busy={busyKey === `cancel:${booking.id}`}
                  />
                ))}
              </PastRidesSection>
            </div>
          )
        ) : rides.length === 0 ? (
          <EmptyState
            icon={Car}
            title="No rides posted yet"
            description="Post your commute and fill your empty seats with students heading the same way."
            action={
              <Link to="/post-ride" className="btn btn-primary">
                <Plus size={16} aria-hidden="true" />
                Post a Ride
              </Link>
            }
          />
        ) : (
          <div className="space-y-6">
            <section aria-label="Active and upcoming posted rides" className="space-y-3">
              <SectionHeader title="Active / Upcoming" count={activeRides.length} accent={activeRides.length > 0} />
              {activeRides.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-5 py-6 text-center dark:border-white/[0.08] dark:bg-[#121215]/60">
                  <p className="text-sm font-semibold text-ink-soft">No active or upcoming posted rides right now.</p>
                  <Link to="/post-ride" className="btn btn-secondary btn-sm mt-3">
                    <Plus size={14} aria-hidden="true" />
                    Post a Ride
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeRides.map((ride) => (
                    <PostedCard
                      key={ride.id}
                      ride={ride}
                      requests={requestsByRide[ride.id] ?? []}
                      driverName={driverName}
                      onCancelRide={() => handleCancelRide(ride)}
                      onDeleteRide={() => handleDeleteRide(ride)}
                      onStartRide={() => handleStartRide(ride)}
                      onCompleteRide={() => handleCompleteRide(ride)}
                      onBookingAction={handleBookingAction}
                      onChat={(booking) =>
                        setActiveChat({
                          bookingId: booking.id,
                          otherUserName: booking.passenger?.full_name || 'Passenger',
                        })
                      }
                      busyKey={busyKey}
                    />
                  ))}
                </div>
              )}
            </section>

            <PastRidesSection
              title="Past / Closed Rides"
              count={pastRides.length}
            >
              {pastRides.map((ride) => (
                <PostedCard
                  key={ride.id}
                  ride={ride}
                  requests={requestsByRide[ride.id] ?? []}
                  driverName={driverName}
                  onCancelRide={() => handleCancelRide(ride)}
                  onDeleteRide={() => handleDeleteRide(ride)}
                  onStartRide={() => handleStartRide(ride)}
                  onCompleteRide={() => handleCompleteRide(ride)}
                  onBookingAction={handleBookingAction}
                  onChat={(booking) =>
                    setActiveChat({
                      bookingId: booking.id,
                      otherUserName: booking.passenger?.full_name || 'Passenger',
                    })
                  }
                  busyKey={busyKey}
                />
              ))}
            </PastRidesSection>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        danger
        busy={confirmBusy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />

      {activeChat && (
        <ChatDrawer
          bookingId={activeChat.bookingId}
          currentUserId={user.id}
          otherUserName={activeChat.otherUserName}
          onClose={() => setActiveChat(null)}
        />
      )}

      <RatingModal
        open={Boolean(ratingBooking)}
        booking={ratingBooking}
        reviewerId={user?.id}
        onClose={() => setRatingBooking(null)}
        onSubmitted={(rideId, score) => {
          setSubmittedRatings((current) => ({ ...current, [rideId]: score }))
          setRatingBooking(null)
          toast.show('Thanks for rating your driver!', 'success')
        }}
      />
    </div>
  )
}
