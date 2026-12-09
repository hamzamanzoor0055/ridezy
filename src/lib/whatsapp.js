/**
 * WhatsApp helpers.
 *
 * Numbers are stored in international format without "+", e.g. 923001234567.
 * The wa.me link only ever becomes reachable once a booking is accepted —
 * see get_booking_contact() in supabase/schema.sql, which is the only way the
 * app obtains the other person's number.
 */

/**
 * Normalises whatever the user typed. Accepts "+92 300 1234567",
 * "0092 300 1234567", "0300 1234567" (Pakistani local) and bare digits.
 * Returns digits only; an 11-digit number starting with 0 is treated as a
 * Pakistani local mobile number.
 */
export function normalizeWhatsApp(input) {
  let digits = String(input ?? '').replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (/^0\d{10}$/.test(digits)) digits = `92${digits.slice(1)}`
  return digits
}

/** True for a plausible international number without the leading +. */
export function isValidWhatsApp(normalized) {
  return /^[1-9]\d{7,14}$/.test(normalized)
}

/** Builds https://wa.me/<number>?text=<message>, opening the chat directly. */
export function buildWhatsAppLink(number, message = '') {
  const digits = normalizeWhatsApp(number)
  const base = `https://wa.me/${encodeURIComponent(digits)}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}

/** Message a passenger sends the driver after their seat is confirmed. */
export function passengerMessage({ driverName, passengerName, ride, seats }) {
  return [
    `Hi ${driverName}, this is ${passengerName}.`,
    `My request for ${seats} on your Ridezy ride from "${ride.pickup_area}" to ${ride.university} was accepted.`,
    `Ride date: ${ride.dateText} at ${ride.timeText}.`,
    'Could you share the exact pickup point?',
  ].join(' ')
}

/** Message the driver sends a passenger whose request they accepted. */
export function driverMessage({ passengerName, driverName, ride, seats }) {
  return [
    `Hi ${passengerName}, this is ${driverName}.`,
    `I've accepted your request for ${seats} on my Ridezy ride from "${ride.pickup_area}" to ${ride.university}.`,
    `Ride date: ${ride.dateText} at ${ride.timeText}.`,
    'Your seat is confirmed — see you at the pickup!',
  ].join(' ')
}

/** Safety share message a passenger or driver can send to friends/family. */
export function shareTripMessage({ driverName, vehicle, route, departureText }) {
  return [
    'Ridezy Trip Safety Share:',
    `Driver: ${driverName || 'Driver'}`,
    vehicle ? `Vehicle: ${vehicle}` : null,
    `Route: ${route}`,
    `Departure: ${departureText}`,
  ]
    .filter(Boolean)
    .join('\n')
}
