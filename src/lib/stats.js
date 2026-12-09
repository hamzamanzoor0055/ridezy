import { getUniversityCoords } from '@/data/locations'
import { haversineKm } from '@/utils/routing'

const DEFAULT_CO2_PER_TRIP_KG = 2.4
const CO2_KG_PER_KM = 0.21

export function tripCo2Kg(ride) {
  if (!ride) return DEFAULT_CO2_PER_TRIP_KG
  const dest = getUniversityCoords(ride.city, ride.university)
  const km =
    Array.isArray(dest) && Number.isFinite(ride.pickup_lat) && Number.isFinite(ride.pickup_lng)
      ? haversineKm({ lat: ride.pickup_lat, lng: ride.pickup_lng }, { lat: dest[0], lng: dest[1] })
      : null
  return km && km > 0.5 ? km * CO2_KG_PER_KM : DEFAULT_CO2_PER_TRIP_KG
}

/**
 * Computes completed trip counts, driver earnings, passenger spend, and
 * estimated CO₂ saved from the user's posted rides and bookings.
 */
export function computeCommuterStats({ rides = [], bookings = [], requestsByRide = {} }) {
  const completedDriverRides = rides.filter((r) => r.status === 'completed')
  const completedPassengerBookings = bookings.filter(
    (b) => b.status === 'accepted' && b.ride?.status === 'completed',
  )

  const driverTrips = completedDriverRides.length
  const passengerTrips = completedPassengerBookings.length
  const totalTrips = driverTrips + passengerTrips

  let earnedRupees = 0
  let spentRupees = 0
  let totalCo2Kg = 0

  for (const ride of completedDriverRides) {
    const acceptedSeats = (requestsByRide[ride.id] ?? [])
      .filter((req) => req.status === 'accepted')
      .reduce((sum, req) => sum + (Number(req.seats_requested) || 0), 0)
    const seatsFilled = acceptedSeats || Math.max(0, (ride.total_seats ?? 0) - (ride.available_seats ?? 0))
    earnedRupees += (Number(ride.fare_per_seat) || 0) * seatsFilled
    totalCo2Kg += tripCo2Kg(ride)
  }

  for (const booking of completedPassengerBookings) {
    const ride = booking.ride
    spentRupees += (Number(ride?.fare_per_seat) || 0) * (Number(booking.seats_requested) || 1)
    totalCo2Kg += tripCo2Kg(ride)
  }

  return {
    driverTrips,
    passengerTrips,
    totalTrips,
    earnedRupees: Math.round(earnedRupees),
    spentRupees: Math.round(spentRupees),
    totalCo2Kg: totalTrips > 0 ? totalCo2Kg.toFixed(1) : '0.0',
  }
}
