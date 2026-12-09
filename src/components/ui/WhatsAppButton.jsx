import { useEffect, useState } from 'react'
import { Lock } from 'lucide-react'
import { fetchBookingContact } from '@/lib/rides'
import { buildWhatsAppLink } from '@/lib/whatsapp'
import { cx } from '@/lib/format'
import { Spinner } from './States'
import { WhatsAppIcon } from './icons'

/**
 * "Contact on WhatsApp" for one booking.
 *
 * The phone number is fetched from the get_booking_contact() RPC, which only
 * answers once the booking is accepted and only to the two people on it. Until
 * then the button stays disabled and no number — not even a hidden one —
 * exists anywhere in the page.
 *
 * Props:
 *   bookingId  id of the accepted booking
 *   message    pre-filled chat text (ride date, pickup area, names)
 *   size       'sm' for compact rows
 */
export default function WhatsAppButton({ bookingId, message, label = 'Contact on WhatsApp', size, className }) {
  const [contact, setContact] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!bookingId) return undefined
    let active = true
    setContact(null)
    setFailed(false)

    fetchBookingContact(bookingId).then(({ contact: next, error }) => {
      if (!active) return
      if (error || !next) {
        console.error('Could not unlock contact details:', error?.message ?? 'no number on file')
        setFailed(true)
      } else {
        setContact(next)
      }
    })
    return () => {
      active = false
    }
  }, [bookingId])

  const classes = cx('btn btn-primary', size === 'sm' && 'btn-sm', className)

  if (!contact) {
    return (
      <button
        type="button"
        className={classes}
        disabled
        title={failed ? 'Contact details could not be loaded' : 'Unlocking contact details…'}
      >
        {failed ? (
          <>
            <Lock size={16} aria-hidden="true" />
            Contact unavailable
          </>
        ) : (
          <>
            <Spinner size={16} />
            Unlocking…
          </>
        )}
      </button>
    )
  }

  return (
    <a
      href={buildWhatsAppLink(contact.whatsapp_number, message)}
      target="_blank"
      rel="noopener noreferrer"
      className={classes}
      title={`Opens a WhatsApp chat with ${contact.full_name || 'the driver'}`}
    >
      <WhatsAppIcon size={size === 'sm' ? 15 : 18} />
      {label}
    </a>
  )
}
