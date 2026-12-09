import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Car, UserRound } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { fetchNextUpRide } from '@/lib/rides'
import { cx, formatTime, relativeDay, rideRoute } from '@/lib/format'
import { useLoad } from '@/hooks'
import StatusBadge from '@/components/ui/StatusBadge'

const ROLES = {
  driver: { label: 'Driver', icon: Car },
  passenger: { label: 'Passenger', icon: UserRound },
}

/**
 * Compact "Next Up" strip for the top of the ride feed. Shows the signed-in
 * user's soonest upcoming ride (a posted ride, or an accepted booking) and
 * renders nothing when there is none — or while loading / on error, so the
 * feed never jumps around for users without a trip.
 */
export default function NextUpBanner({ className }) {
  const { user } = useAuth()
  const { data } = useLoad(async () => {
    const { nextUp, error } = await fetchNextUpRide(user?.id)
    if (error) throw error
    return nextUp
  }, [user?.id])

  if (!data?.ride) return null

  const { ride, role } = data
  const { from, to } = rideRoute(ride)
  const inProgress = ride.status === 'in_progress'
  const RoleIcon = ROLES[role].icon
  const when = `${relativeDay(ride.departure_time)} · ${formatTime(ride.departure_time)}`

  return (
    <section
      aria-label={inProgress ? 'Your ride in progress' : 'Your next ride'}
      className={cx(
        'card flex shrink-0 flex-col gap-2.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:gap-4 sm:px-4',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5 sm:flex-1">
        {inProgress ? (
          <StatusBadge status="in_progress" label="In Progress" />
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-tint px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-teal-text ring-1 ring-inset ring-accent/25">
            <Calendar size={13} strokeWidth={2.6} aria-hidden="true" />
            Next Up
          </span>
        )}
        <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-ink">
          <span className="truncate" title={from}>
            {from}
          </span>
          <ArrowRight size={14} className="shrink-0 text-ink-faint" aria-hidden="true" />
          <span className="truncate" title={to}>
            {to}
          </span>
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-ink-soft">
          <span className="whitespace-nowrap tabular-nums">{when}</span>
          <span className="chip shrink-0 py-1">
            <RoleIcon size={12} aria-hidden="true" />
            {ROLES[role].label}
          </span>
        </div>
        <Link to={`/rides/${ride.id}`} className="btn btn-primary btn-sm shrink-0">
          View Ride
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
