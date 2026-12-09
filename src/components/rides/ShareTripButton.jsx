import { Share2 } from 'lucide-react'
import { useToast } from '@/context/ToastContext'
import { cx, formatDateTime } from '@/lib/format'
import { shareTripMessage } from '@/lib/whatsapp'

const isMobileBrowser = () =>
  typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

/**
 * One-click safety button: opens WhatsApp on mobile (or copies the pre-filled
 * safety message to clipboard on desktop, falling back to WhatsApp web).
 */
export default function ShareTripButton({ ride, driverName, size = 'md', className }) {
  const toast = useToast()
  if (!ride) return null

  const vehicleParts = [ride.vehicle_color, ride.vehicle_model].filter(Boolean).join(' ')
  const vehicle = [vehicleParts, ride.vehicle_plate ? `(${ride.vehicle_plate})` : ''].filter(Boolean).join(' ')
  const arrow = ride.direction === 'from_uni' ? '←' : '→'
  const route = `${ride.pickup_area} ${arrow} ${ride.university}${ride.city ? ` (${ride.city})` : ''}`
  const message = shareTripMessage({
    driverName: driverName || ride.driver?.full_name || 'Driver',
    vehicle,
    route,
    departureText: formatDateTime(ride.departure_time),
  })

  const openWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
  }

  const handleShare = async () => {
    if (isMobileBrowser()) {
      openWhatsApp()
      return
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(message)
        toast.show('Trip safety details copied! Paste in WhatsApp or SMS to share.', 'success')
        return
      } catch {
        // Fall through to WhatsApp link if clipboard permission is blocked.
      }
    }
    openWhatsApp()
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      title="Share trip safety details with a friend or family member"
      className={cx('btn btn-outline', size === 'sm' && 'btn-sm', className)}
    >
      <Share2 size={size === 'sm' ? 14 : 16} aria-hidden="true" />
      Share Trip
    </button>
  )
}
