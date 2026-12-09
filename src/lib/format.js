/**
 * Display formatting and small date helpers. Everything renders in the
 * browser's time zone; `departure_time` arrives from the database as UTC.
 */

const DATE_LONG = new Intl.DateTimeFormat('en-PK', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const DATE_SHORT = new Intl.DateTimeFormat('en-PK', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const TIME = new Intl.DateTimeFormat('en-PK', { hour: 'numeric', minute: '2-digit' })

function toDate(value) {
  if (value instanceof Date) return value
  return value ? new Date(value) : null
}

export function formatDate(value, { year = true } = {}) {
  const date = toDate(value)
  if (!date || Number.isNaN(date.getTime())) return '—'
  return (year ? DATE_LONG : DATE_SHORT).format(date)
}

export function formatTime(value) {
  const date = toDate(value)
  if (!date || Number.isNaN(date.getTime())) return '—'
  return TIME.format(date)
}

export function formatDateTime(value) {
  return `${formatDate(value, { year: false })} · ${formatTime(value)}`
}

/** "Rs. 250", "Rs. 1,250.50" or "Free". */
export function formatFare(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '—'
  if (amount === 0) return 'Free'
  const options = Number.isInteger(amount) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  return `Rs. ${amount.toLocaleString('en-PK', options)}`
}

export function isPast(value) {
  const date = toDate(value)
  return Boolean(date) && date.getTime() < Date.now()
}

export function seatsLabel(count) {
  const n = Number(count) || 0
  return `${n} ${n === 1 ? 'seat' : 'seats'}`
}

/** Where a ride starts and ends in travel order. */
export function rideRoute(ride) {
  if (!ride) return { from: '', to: '' }
  return ride.direction === 'from_uni'
    ? { from: ride.university, to: ride.pickup_area }
    : { from: ride.pickup_area, to: ride.university }
}

export const DIRECTION_LABELS = {
  to_uni: 'To University',
  from_uni: 'From University',
}

export const BOOKING_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Expired',
  no_show: 'No-show',
  // Ride lifecycle statuses (rides.status) share the same badge component.
  open: 'Open',
  full: 'Full',
  in_progress: 'In Progress',
  completed: 'Completed',
}

/** Ride is open and accepting new seat requests. */
export const isRideOpen = (status) => status === 'open'

/** Rides a driver can still start or cancel: open, or full (every seat taken, not yet departed). */
export const isRideStartable = (status) => status === 'open' || status === 'full'

const pad = (n) => String(n).padStart(2, '0')

/** Local wall-clock value for <input type="datetime-local">: 2026-11-25T08:30 */
export function toDateTimeLocalValue(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Local calendar date for <input type="date">: 2026-11-25 */
export function toDateInputValue(date) {
  return toDateTimeLocalValue(date).slice(0, 10)
}

/** Parses a datetime-local string in the browser's time zone. */
export function parseDateTimeLocal(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** The [start, end) interval, in local time, covered by a date input's value. */
export function dayRange(dateInput) {
  const [year, month, day] = String(dateInput).split('-').map(Number)
  return {
    start: new Date(year, month - 1, day),
    end: new Date(year, month - 1, day + 1),
  }
}

/** "Today", "Tomorrow" or the weekday for a date within the next few days. */
export function relativeDay(value) {
  const date = toDate(value)
  if (!date) return ''
  const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = Math.round((startOf(date) - startOf(new Date())) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  return new Intl.DateTimeFormat('en-PK', { weekday: 'short' }).format(date)
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  return parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

/** Join class names, skipping anything falsy. */
export function cx(...classes) {
  return classes.filter(Boolean).join(' ')
}
