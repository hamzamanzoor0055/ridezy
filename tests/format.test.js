import { describe, it, expect } from 'vitest'
import {
  formatDate,
  formatTime,
  formatFare,
  seatsLabel,
  rideRoute,
  isRideOpen,
  isRideStartable,
  toDateTimeLocalValue,
  toDateInputValue,
  initials,
  cx,
} from '@/lib/format'

describe('format helpers', () => {
  it('formats fares in PKR and handles free or invalid values', () => {
    expect(formatFare(0)).toBe('Free')
    expect(formatFare(250)).toBe('Rs. 250')
    expect(formatFare(1250.5)).toBe('Rs. 1,250.50')
    expect(formatFare('invalid')).toBe('—')
  })

  it('pluralizes seat labels correctly', () => {
    expect(seatsLabel(1)).toBe('1 seat')
    expect(seatsLabel(3)).toBe('3 seats')
    expect(seatsLabel(0)).toBe('0 seats')
  })

  it('resolves ride origin and destination by direction', () => {
    expect(
      rideRoute({ direction: 'to_uni', pickup_area: 'F-10', university: 'Bahria University' }),
    ).toEqual({ from: 'F-10', to: 'Bahria University' })

    expect(
      rideRoute({ direction: 'from_uni', pickup_area: 'F-10', university: 'Bahria University' }),
    ).toEqual({ from: 'Bahria University', to: 'F-10' })

    expect(rideRoute(null)).toEqual({ from: '', to: '' })
  })

  it('checks ride status helpers', () => {
    expect(isRideOpen('open')).toBe(true)
    expect(isRideOpen('full')).toBe(false)
    expect(isRideStartable('open')).toBe(true)
    expect(isRideStartable('full')).toBe(true)
    expect(isRideStartable('completed')).toBe(false)
  })

  it('formats local date/time input strings and fallbacks', () => {
    const sample = new Date(2026, 10, 25, 8, 30)
    expect(toDateTimeLocalValue(sample)).toBe('2026-11-25T08:30')
    expect(toDateInputValue(sample)).toBe('2026-11-25')
    expect(formatDate(null)).toBe('—')
    expect(formatTime('not-a-date')).toBe('—')
  })

  it('builds initials and joins class names', () => {
    expect(initials('Muhammad Hamza Manzoor')).toBe('MH')
    expect(initials('')).toBe('')
    expect(cx('btn', false, null, 'active')).toBe('btn active')
  })
})