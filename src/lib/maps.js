import { CITY_NAMES, getUniversityMapsQuery } from '@/data/locations'

/**
 * Validates and normalizes a (lat, lng) pair strictly in [lat, lng] order.
 * Rejects null, empty strings, non-finite values, out-of-range coordinates,
 * and (0, 0) dummy coordinates.
 */
export function parseCoordPair(lat, lng) {
  if (lat === null || lat === undefined || lat === '' || lng === null || lng === undefined || lng === '') {
    return null
  }
  const latNum = Number(lat)
  const lngNum = Number(lng)
  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) return null
  if (latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) return null
  if (latNum === 0 && lngNum === 0) return null
  return [latNum, lngNum]
}

/**
 * Formats a text location for Google Maps search, appending
 * ", <city>, Pakistan" (defaulting to ", Islamabad, Pakistan") whenever no
 * city or country is already present in the text.
 */
export function formatLocationText(text, city) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return ''

  const lower = trimmed.toLowerCase()
  const cleanCity = String(city ?? '').trim()
  const hasCountry = /\bpakistan\b/i.test(trimmed)
  const hasCity =
    (cleanCity && lower.includes(cleanCity.toLowerCase())) ||
    CITY_NAMES.some((known) => lower.includes(known.toLowerCase()))

  if (hasCity || hasCountry) return trimmed
  return `${trimmed}, ${cleanCity || 'Islamabad'}, Pakistan`
}

function resolvePinOrText(coords, text, city) {
  if (coords) return `${coords[0]},${coords[1]}`
  return formatLocationText(text, city)
}

/**
 * Official Google Maps Directions URL:
 *   https://www.google.com/maps/dir/?api=1&origin=...&destination=...&travelmode=driving
 *
 * Dynamically binds the campus endpoint from `ride.university` using its exact
 * full searchable campus name + city/country (so Google Maps never snaps rough
 * sector coordinates to a neighboring campus), and binds the pickup/drop-off
 * endpoint from the ride's pin coordinates (strictly `lat,lng`) or formatted area text.
 *
 * Respects `ride.direction`:
 *   - 'to_uni':   origin = pickup point, destination = campus
 *   - 'from_uni': origin = campus,       destination = drop-off point
 *
 * Returns null if either origin or destination is empty.
 */
export function buildGoogleMapsUrl(ride, acceptedBookings = []) {
  if (!ride) return null

  const pickupCoords = parseCoordPair(ride.pickup_lat, ride.pickup_lng)
  const pickupEndpoint = resolvePinOrText(pickupCoords, ride.pickup_area, ride.city)
  const campusEndpoint = getUniversityMapsQuery(ride.university, ride.city)

  const isFromUni = ride.direction === 'from_uni'
  const origin = isFromUni ? campusEndpoint : pickupEndpoint
  const destination = isFromUni ? pickupEndpoint : campusEndpoint

  if (!origin || !destination) return null

  const waypoints = (Array.isArray(acceptedBookings) ? acceptedBookings : [])
    .map((booking) => {
      const stopCoords = parseCoordPair(booking?.pickup_lat, booking?.pickup_lng)
      return resolvePinOrText(stopCoords, booking?.pickup_label, ride.city)
    })
    .filter(Boolean)

  const params = [
    'api=1',
    `origin=${encodeURIComponent(origin)}`,
    `destination=${encodeURIComponent(destination)}`,
  ]
  if (waypoints.length > 0) {
    params.push(`waypoints=${encodeURIComponent(waypoints.join('|'))}`)
  }
  params.push('travelmode=driving')

  return `https://www.google.com/maps/dir/?${params.join('&')}`
}
