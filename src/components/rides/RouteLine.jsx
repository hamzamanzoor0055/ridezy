import { rideRoute, cx } from '@/lib/format'

/**
 * A ride's journey in travel order: a ring for the origin, a diamond for the
 * destination, joined by a dotted line.
 */
export default function RouteLine({ ride, className }) {
  const { from, to } = rideRoute(ride)
  return (
    <div className={cx('flex items-stretch gap-3', className)}>
      <div className="flex w-2.5 flex-col items-center" aria-hidden="true">
        <span className="mt-[5px] h-2.5 w-2.5 shrink-0 rounded-full border-2 border-teal bg-surface" />
        <span className="my-1 min-h-4 w-0 flex-1 border-l-2 border-dotted border-line" />
        <span className="mb-[3px] h-2 w-2 shrink-0 rotate-45 bg-teal" />
      </div>
      <div className="min-w-0 flex-1 text-sm leading-5">
        <p className="truncate font-semibold text-ink" title={from}>
          {from}
        </p>
        <p className="mt-1 truncate text-ink-soft" title={to}>
          {to}
        </p>
      </div>
    </div>
  )
}
