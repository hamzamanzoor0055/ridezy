import { Navigation } from 'lucide-react'
import { buildGoogleMapsUrl } from '@/lib/maps'
import { cx } from '@/lib/format'

/** Primary "Open in Google Maps" link; renders nothing if the route can't be built. */
export default function GoogleMapsButton({ ride, bookings, className }) {
  const href = buildGoogleMapsUrl(ride, bookings)
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cx('btn btn-primary', className)}
    >
      <Navigation size={14} aria-hidden="true" />
      Open in Google Maps
    </a>
  )
}
