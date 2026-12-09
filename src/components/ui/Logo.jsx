import { Link } from 'react-router-dom'
import { Route } from 'lucide-react'
import { cx } from '@/lib/format'

const SIZES = {
  sm: { box: 'h-8 w-8 rounded-lg', icon: 16, text: 'text-lg' },
  md: { box: 'h-9 w-9 rounded-xl', icon: 19, text: 'text-xl' },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 25, text: 'text-3xl' },
}

/**
 * Ridezy wordmark: "Ride" in deep navy, "zy" in vibrant teal.
 * `onDark` switches "Ride" to white for placement on dark backgrounds.
 */
export default function Logo({ size = 'md', to = '/', onDark = false, className }) {
  const dims = SIZES[size]
  return (
    <Link
      to={to}
      aria-label="Ridezy — home"
      className={cx('group inline-flex shrink-0 items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent', className)}
    >
      <span
        className={cx(
          'grid place-items-center bg-teal text-navy shadow-[0_6px_16px_-8px_rgba(41,199,181,0.9)] transition-transform duration-300 group-hover:-rotate-6',
          dims.box,
        )}
      >
        <Route size={dims.icon} strokeWidth={2.6} aria-hidden="true" />
      </span>
      <span className={cx('leading-none font-extrabold tracking-tight', dims.text)}>
        <span className={onDark ? 'text-white' : 'text-ink'}>Ride</span>
        <span className="text-teal">zy</span>
      </span>
    </Link>
  )
}
