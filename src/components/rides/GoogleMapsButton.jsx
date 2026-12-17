import { Navigation } from 'lucide-react'
import { buildGoogleMapsUrl } from '@/lib/maps'
import { cx } from '@/lib/format'

/**
 * Primary "Open in Google Maps" action. Renders a disabled button when origin
 * or destination is missing instead of linking to an invalid/undefined route.
 */
export default function GoogleMapsButton({ ride, bookings, size = 'md', className }) {
  const href = buildGoogleMapsUrl(ride, bookings)
  const sizeClass = size === 'sm' ? 'btn-sm' : undefined
  if (!href) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        title="Origin or destination is missing for this ride"
        className={cx('btn btn-primary', sizeClass, className)}
      >
        <Navigation size={14} aria-hidden="true" />
        Open in Google Maps
      </button>
    )
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cx('btn btn-primary', sizeClass, className)}
    >
      <Navigation size={14} aria-hidden="true" />
      Open in Google Maps
    </a>
  )
}
