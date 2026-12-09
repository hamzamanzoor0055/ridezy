import { getUniversityCoords } from '@/data/locations'

const isNum = (n) => typeof n === 'number' && Number.isFinite(n)

/**
 * Google Maps Directions link (free, no API key): driver start -> accepted
 * passenger pickups -> university. `acceptedBookings` are bookings/stops with
 * pickup_lat / pickup_lng; those without coordinates are skipped. Returns
 * null when the ride has no usable start or destination.
 */
export function buildGoogleMapsUrl(ride, acceptedBookings = []) {
  const destination = getUniversityCoords(ride?.city, ride?.university)
  if (!ride || !isNum(ride.pickup_lat) || !isNum(ride.pickup_lng)) return null
  if (!Array.isArray(destination) || !isNum(destination[0]) || !isNum(destination[1])) return null

  const waypoints = acceptedBookings
    .filter((b) => isNum(b.pickup_lat) && isNum(b.pickup_lng))
    .map((b) => `${b.pickup_lat},${b.pickup_lng}`)
    .join('|')

  let url =
    `https://www.google.com/maps/dir/?api=1&origin=${ride.pickup_lat},${ride.pickup_lng}` +
    `&destination=${destination[0]},${destination[1]}`
  if (waypoints) url += `&waypoints=${encodeURIComponent(waypoints)}`
  return `${url}&travelmode=driving`
}
