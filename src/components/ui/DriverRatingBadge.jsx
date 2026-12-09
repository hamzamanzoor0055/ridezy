import { Star } from 'lucide-react'
import { cx } from '@/lib/format'

/**
 * Displays a driver's average rating (`★ 4.9 (4)`) in amber, or a subtle
 * `New` badge when they have 0 ratings so far.
 */
export default function DriverRatingBadge({ rating, className }) {
  if (!rating || !rating.count) {
    return (
      <span
        className={cx(
          'inline-flex shrink-0 items-center rounded-full bg-elevated px-2 py-0.5 text-[11px] font-semibold text-ink-faint ring-1 ring-inset ring-line',
          className,
        )}
      >
        New
      </span>
    )
  }

  return (
    <span
      title={`Average rating ${rating.average.toFixed(1)} from ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}`}
      className={cx(
        'inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[11px] font-bold text-amber-600 ring-1 ring-inset ring-amber-500/25 tabular-nums dark:text-amber-400',
        className,
      )}
    >
      <Star size={11} className="fill-current" aria-hidden="true" />
      {rating.average.toFixed(1)}
      <span className="font-medium opacity-75">({rating.count})</span>
    </span>
  )
}
