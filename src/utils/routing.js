/**
 * Driving-route helpers on top of the free public OSRM demo server
 * (https://router.project-osrm.org) — no API key, no account.
 *
 * The demo server is community-run, so every network call here may fail or
 * hang. All functions are allowed to fail: they resolve to null instead of
 * throwing, and callers simply skip the route display.
 */

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving'
const FUEL_RUPEES_PER_KM = 25
const MIN_FARE = 50

const isValidPoint = (point) =>
  Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1])

/** Accepts a [lat, lng] pair or a { lat, lng } waypoint object. */
const toPoint = (waypoint) => (Array.isArray(waypoint) ? waypoint : [waypoint?.lat, waypoint?.lng])

/**
 * Driving route between two [lat, lng] points, optionally bending through
 * waypoints — an array of { lat, lng } passenger pickup stops.
 *
 * Returns { coordinates, distanceKm, durationMins } — coordinates converted
 * from OSRM's GeoJSON [lng, lat] pairs to Leaflet's [lat, lng], and the
 * distance/duration totals for the whole trip through every stop — or null
 * when the request fails or the points cannot be routed.
 */
export async function getDrivingRoute(start, end, waypoints = []) {
  if (!isValidPoint(start) || !isValidPoint(end)) return null
  try {
    // One OSRM request per route: coordinates as {lng},{lat} pairs joined by
    // ";", so the returned polyline already bends through every stop and the
    // totals cover the whole trip.
    const stops = [start, ...waypoints.map(toPoint).filter(isValidPoint), end]
    const path = stops.map(([lat, lng]) => `${lng},${lat}`).join(';')
    const response = await fetch(`${OSRM_BASE}/${path}?overview=full&geometries=geojson`)
    if (!response.ok) return null
    const data = await response.json()
    const route = data?.routes?.[0]
    if (!route?.geometry?.coordinates?.length || !(route.distance > 0)) return null
    return {
      coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distanceKm: route.distance / 1000,
      durationMins: Math.max(1, Math.round(route.duration / 60)),
    }
  } catch {
    return null
  }
}

/**
 * Fuel-split suggestion: the whole trip costs ~Rs. 25/km, shared by the driver
 * plus every seat offered (totalSeats + 1 people). Rounded to the nearest
 * Rs. 10, never below Rs. 50. Returns null for unusable input.
 */
export function estimateFarePerSeat(distanceKm, totalSeats) {
  const km = Number(distanceKm)
  const seats = Number(totalSeats)
  if (!Number.isFinite(km) || km <= 0 || !Number.isFinite(seats) || seats < 1) return null
  const perSeat = (km * FUEL_RUPEES_PER_KM) / (seats + 1)
  return Math.max(MIN_FARE, Math.round(perSeat / 10) * 10)
}

/** "3.2" under 10 km, whole kilometres above — for badges and chips. */
export function formatDistanceKm(distanceKm) {
  const km = Number(distanceKm)
  if (!Number.isFinite(km) || km <= 0) return null
  return km < 10 ? km.toFixed(1) : String(Math.round(km))
}

/** Great-circle (Haversine) distance in kilometres between two { lat, lng } points, or null. */
export function haversineKm(a, b) {
  if (
    !Number.isFinite(a?.lat) ||
    !Number.isFinite(a?.lng) ||
    !Number.isFinite(b?.lat) ||
    !Number.isFinite(b?.lng)
  ) {
    return null
  }
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

/** "1.4 km away" / "<0.1 km away" / "12 km away", or null when unusable. */
export function formatDistanceAway(distanceKm) {
  const km = Number(distanceKm)
  if (!Number.isFinite(km) || km < 0) return null
  if (km < 0.1) return '<0.1 km away'
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km away`
}
