/**
 * Free OpenStreetMap Nominatim helpers — no API key. Public usage policy:
 * keep request volume low (callers debounce) and never throw: failures
 * resolve to empty results / null.
 */

const NOMINATIM = 'https://nominatim.openstreetmap.org'
// left,top,right,bottom — biases results towards Islamabad / Rawalpindi.
const VIEWBOX = '72.8,33.8,73.3,33.5'

const round6 = (n) => Number(Number(n).toFixed(6))

/** "G-11 Markaz, Islamabad" style title + remainder from a Nominatim result. */
function describePlace(item) {
  const parts = String(item.display_name || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  const name = item.name || parts[0] || 'Unnamed place'
  const rest = parts.filter((part) => part !== name).slice(0, 2)
  return { name, subtitle: rest.join(', ') }
}

export async function searchPlaces(query, signal) {
  const q = query.trim()
  if (q.length < 2) return []
  try {
    const url =
      `${NOMINATIM}/search?format=json&addressdetails=0&countrycodes=pk&limit=5` +
      `&viewbox=${VIEWBOX}&q=${encodeURIComponent(q)}`
    const response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
    if (!response.ok) return []
    const data = await response.json()
    return (Array.isArray(data) ? data : [])
      .filter((item) => Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lon)))
      .map((item) => {
        const { name, subtitle } = describePlace(item)
        return {
          id: String(item.place_id),
          name,
          subtitle,
          label: subtitle ? `${name}, ${subtitle.split(',')[0]}` : name,
          lat: round6(item.lat),
          lng: round6(item.lon),
        }
      })
  } catch {
    return []
  }
}

/** A short area/landmark name for coordinates, or null when unavailable. */
export async function reverseGeocode(lat, lng) {
  try {
    const response = await fetch(
      `${NOMINATIM}/reverse?format=json&zoom=17&addressdetails=1&lat=${lat}&lon=${lng}`,
      { headers: { Accept: 'application/json' } },
    )
    if (!response.ok) return null
    const data = await response.json()
    const a = data?.address ?? {}
    const specific =
      data?.name || a.amenity || a.building || a.shop || a.leisure || a.tourism || a.road
    const area = a.neighbourhood || a.suburb || a.quarter || a.city_district || a.village || a.town || a.city
    const pieces = [specific, area].filter((value, i, all) => value && all.indexOf(value) === i)
    if (pieces.length) return pieces.slice(0, 2).join(', ')
    return String(data?.display_name || '').split(',').slice(0, 2).join(',').trim() || null
  } catch {
    return null
  }
}
