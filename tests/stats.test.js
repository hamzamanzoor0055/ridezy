import { describe, it, expect } from 'vitest'
import { tripCo2Kg, computeCommuterStats } from '@/lib/stats'

describe('commuter stats helpers', () => {
  it('returns default CO2 estimate when coordinates are unavailable', () => {
    expect(tripCo2Kg(null)).toBe(2.4)
    expect(tripCo2Kg({ city: 'Unknown', university: 'Unknown' })).toBe(2.4)
  })

  it('returns zeroed stats when there are no completed rides or bookings', () => {
    expect(computeCommuterStats({})).toEqual({
      driverTrips: 0,
      passengerTrips: 0,
      totalTrips: 0,
      earnedRupees: 0,
      spentRupees: 0,
      totalCo2Kg: '0.0',
    })
  })

  it('aggregates completed driver earnings, passenger spend and CO2 saved', () => {
    const stats = computeCommuterStats({
      rides: [
        { id: 'r1', status: 'completed', fare_per_seat: 250, total_seats: 3, available_seats: 1 },
        { id: 'r2', status: 'open', fare_per_seat: 300, total_seats: 3, available_seats: 3 },
      ],
      requestsByRide: {
        r1: [
          { status: 'accepted', seats_requested: 2 },
          { status: 'rejected', seats_requested: 1 },
        ],
      },
      bookings: [
        { status: 'accepted', seats_requested: 1, ride: { status: 'completed', fare_per_seat: 200 } },
        { status: 'pending', seats_requested: 1, ride: { status: 'open', fare_per_seat: 200 } },
      ],
    })

    expect(stats).toEqual({
      driverTrips: 1,
      passengerTrips: 1,
      totalTrips: 2,
      earnedRupees: 500,
      spentRupees: 200,
      totalCo2Kg: '4.8',
    })
  })
})