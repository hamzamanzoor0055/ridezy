import { Link } from 'react-router-dom'
import { ArrowRight, Car, Clock, GraduationCap, Home, LocateFixed, Navigation, Users } from 'lucide-react'
import Avatar from '@/components/ui/Avatar'
import DriverRatingBadge from '@/components/ui/DriverRatingBadge'
import FemaleOnlyBadge from '@/components/ui/FemaleOnlyBadge'
import VerifiedStudentBadge from '@/components/ui/VerifiedStudentBadge'
import RouteLine from '@/components/rides/RouteLine'
import { cx, DIRECTION_LABELS, formatFare, relativeDay, formatTime, seatsLabel } from '@/lib/format'
import { formatDistanceAway } from '@/utils/routing'

/**
 * One ride in the feed, kept compact: driver + price on top, route in the
 * middle, vehicle + "View Ride" at the bottom. The whole card links to the
 * ride; the locate button sits above that link and flies the map to the pin.
 */
export default function RideCard({ ride, distanceKm = null, driverRating = null, onLocate, onHover, highlighted = false }) {
  const driver = ride.driver
  const DirectionIcon = ride.direction === 'from_uni' ? Home : GraduationCap
  const vehicle = [ride.vehicle_color, ride.vehicle_model].filter(Boolean).join(' ')
  const distanceAway = formatDistanceAway(distanceKm)

  return (
    <article
      onMouseEnter={() => onHover?.(ride.id)}
      onMouseLeave={() => onHover?.(null)}
      className={cx(
        'card relative p-4 transition-all duration-200 hover:border-teal/60 hover:shadow-pop',
        highlighted && 'border-teal ring-4 ring-teal/15',
      )}
    >
      <Link
        to={`/rides/${ride.id}`}
        aria-label={`View ride from ${ride.pickup_area} to ${ride.university}`}
        className="absolute inset-0 z-10 rounded-2xl"
      />

      {/* Top: driver + price pill */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar src={driver?.avatar_url} name={driver?.full_name} size={38} className="ring-line" />
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-ink">
              <span className="truncate">{driver?.full_name || 'Driver'}</span>
              <VerifiedStudentBadge verified={Boolean(driver?.is_edu_verified)} size={14} />
              <DriverRatingBadge rating={driverRating} />
            </p>
            <p className="truncate text-xs text-ink-faint">{driver?.university || 'University'}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-accent-tint px-3 py-1 text-sm font-extrabold text-teal-text">
          {ride.fare_per_seat > 0 ? formatFare(ride.fare_per_seat) : 'Free'}
          {ride.fare_per_seat > 0 && <span className="text-[11px] font-semibold"> /seat</span>}
        </span>
      </div>

      {/* Middle: inset route connector + when / seats / distance */}
      <div className="mt-3 rounded-xl bg-elevated/60 p-3">
        <RouteLine ride={ride} />
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold text-ink-soft">
          <span className="inline-flex items-center gap-1">
            <Clock size={13} className="text-teal-text" aria-hidden="true" />
            {relativeDay(ride.departure_time)}, {formatTime(ride.departure_time)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users size={13} className="text-teal-text" aria-hidden="true" />
            {seatsLabel(ride.available_seats)} left
          </span>
          <span className="inline-flex items-center gap-1">
            <DirectionIcon size={13} className="text-teal-text" aria-hidden="true" />
            {DIRECTION_LABELS[ride.direction]}
          </span>
          {distanceAway && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-tint px-2 py-0.5 text-[11px] font-bold text-teal-text tabular-nums">
              <Navigation size={11} aria-hidden="true" />
              {distanceAway}
            </span>
          )}
          {ride.gender_preference === 'female_only' && <FemaleOnlyBadge />}
        </div>
      </div>

      {/* Bottom: vehicle + actions */}
      <div className="relative z-20 mt-3 flex items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink-soft">
          <Car size={14} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{vehicle || 'Vehicle'}</span>
        </span>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onLocate?.(ride.id)}
            className="btn btn-ghost btn-sm px-2"
            aria-label="Show on map"
            title="Show on map"
          >
            <LocateFixed size={15} aria-hidden="true" />
          </button>
          <Link
            to={`/rides/${ride.id}`}
            onClick={(e) => e.stopPropagation()}
            className="btn btn-primary btn-sm group"
          >
            View Ride
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
