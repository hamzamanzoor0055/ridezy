import { describe, it, expect } from 'vitest'
import { buildGoogleMapsUrl, formatLocationText, parseCoordPair } from '@/lib/maps'
import { getCampusEntry, getUniversityCoords, getUniversityMapsQuery } from '@/data/locations'

describe('University campus single source of truth & Google Maps URL helpers', () => {
  it('validates numeric coordinates strictly in lat,lng order and rejects dummy/invalid pairs', () => {
    expect(parseCoordPair(33.6844, 73.0479)).toEqual([33.6844, 73.0479])
    expect(parseCoordPair('33.7156', '73.0289')).toEqual([33.7156, 73.0289])
    expect(parseCoordPair(0, 0)).toBeNull()
    expect(parseCoordPair(95, 73)).toBeNull()
    expect(parseCoordPair(33.7, 190)).toBeNull()
    expect(parseCoordPair(null, 73.04)).toBeNull()
    expect(parseCoordPair('', '')).toBeNull()
  })

  it('appends ", Islamabad, Pakistan" to text locations only when no city/country is present', () => {
    expect(formatLocationText('G-11 Markaz')).toBe('G-11 Markaz, Islamabad, Pakistan')
    expect(formatLocationText('F-10 Markaz', 'Islamabad')).toBe('F-10 Markaz, Islamabad, Pakistan')
    expect(formatLocationText('G-11 Markaz, Islamabad')).toBe('G-11 Markaz, Islamabad')
    expect(formatLocationText('NUST H-12, Islamabad, Pakistan')).toBe('NUST H-12, Islamabad, Pakistan')
    expect(formatLocationText('Saddar', 'Rawalpindi')).toBe('Saddar, Rawalpindi, Pakistan')
    expect(formatLocationText('')).toBe('')
  })

  it('resolves exact campus queries and returns null (never dummy city center) for unmapped coordinates', () => {
    expect(getUniversityMapsQuery('Bahria University — H-11 Campus', 'Islamabad')).toBe(
      'Bahria University H-11 Campus, Islamabad, Pakistan',
    )
    expect(getUniversityMapsQuery('FAST-NUCES — H-11 Campus', 'Islamabad')).toBe(
      'FAST-NUCES H-11 Campus, Islamabad, Pakistan',
    )
    expect(getUniversityMapsQuery('CUST', 'Islamabad')).toBe(
      'Capital University of Science and Technology (CUST), Islamabad, Pakistan',
    )
    expect(getCampusEntry('Bahria University — E-8 Campus', 'Islamabad')?.coords).toEqual([33.7156, 73.0289])
    expect(getUniversityCoords('Islamabad', 'Unknown Custom College')).toBeNull()
    expect(getUniversityMapsQuery('Unknown Custom College', 'Islamabad')).toBe(
      'Unknown Custom College, Islamabad, Pakistan',
    )
  })

  it('prefers full campus name + city/country over rough sector coords for to_uni rides', () => {
    const url = buildGoogleMapsUrl({
      city: 'Islamabad',
      university: 'Bahria University — H-11 Campus',
      direction: 'to_uni',
      pickup_area: 'Bahria Town Phase 7',
      pickup_lat: 33.5234,
      pickup_lng: 73.0912,
    })

    expect(url).toBe(
      `https://www.google.com/maps/dir/?api=1&origin=33.5234%2C73.0912&destination=${encodeURIComponent('Bahria University H-11 Campus, Islamabad, Pakistan')}&travelmode=driving`,
    )
  })

  it('swaps origin and destination dynamically for from_uni rides', () => {
    const url = buildGoogleMapsUrl({
      city: 'Islamabad',
      university: 'FAST-NUCES — H-11 Campus',
      direction: 'from_uni',
      pickup_area: 'G-11 Markaz',
      pickup_lat: 33.6689,
      pickup_lng: 72.9987,
    })

    expect(url).toBe(
      `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('FAST-NUCES H-11 Campus, Islamabad, Pakistan')}&destination=33.6689%2C72.9987&travelmode=driving`,
    )
  })

  it('falls back to formatted text when pickup coordinates are absent', () => {
    const url = buildGoogleMapsUrl({
      city: 'Islamabad',
      university: 'NUST — H-12 Campus',
      direction: 'to_uni',
      pickup_area: 'F-10 Markaz',
      pickup_lat: null,
      pickup_lng: null,
    })

    expect(url).toBe(
      `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('F-10 Markaz, Islamabad, Pakistan')}&destination=${encodeURIComponent('NUST H-12 Campus, Islamabad, Pakistan')}&travelmode=driving`,
    )
  })

  it('includes valid passenger waypoints and skips invalid stops', () => {
    const url = buildGoogleMapsUrl(
      {
        city: 'Islamabad',
        university: 'NUST — H-12 Campus',
        direction: 'to_uni',
        pickup_area: 'F-10 Markaz',
        pickup_lat: 33.6942,
        pickup_lng: 73.0123,
      },
      [
        { pickup_lat: 33.671, pickup_lng: 73.005 },
        { pickup_lat: 0, pickup_lng: 0, pickup_label: '' },
      ],
    )

    expect(url).toBe(
      `https://www.google.com/maps/dir/?api=1&origin=33.6942%2C73.0123&destination=${encodeURIComponent('NUST H-12 Campus, Islamabad, Pakistan')}&waypoints=33.671%2C73.005&travelmode=driving`,
    )
  })

  it('returns null when origin or destination is empty instead of producing undefined', () => {
    expect(buildGoogleMapsUrl(null)).toBeNull()
    expect(buildGoogleMapsUrl({ city: 'Islamabad', university: '', pickup_area: 'F-10' })).toBeNull()
    expect(buildGoogleMapsUrl({ city: 'Islamabad', university: 'NUST — H-12 Campus', pickup_area: '' })).toBeNull()
    expect(
      buildGoogleMapsUrl({
        city: 'Islamabad',
        university: 'NUST — H-12 Campus',
        pickup_area: '   ',
        pickup_lat: 0,
        pickup_lng: 0,
      }),
    ).toBeNull()
  })
})

