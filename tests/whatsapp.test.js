import { describe, it, expect } from 'vitest'
import {
  normalizeWhatsApp,
  isValidWhatsApp,
  buildWhatsAppLink,
  passengerMessage,
  driverMessage,
  shareTripMessage,
} from '@/lib/whatsapp'

describe('WhatsApp helpers', () => {
  it('normalizes local Pakistani and international phone formats', () => {
    expect(normalizeWhatsApp('0300 1234567')).toBe('923001234567')
    expect(normalizeWhatsApp('+92 300 1234567')).toBe('923001234567')
    expect(normalizeWhatsApp('0092-300-1234567')).toBe('923001234567')
  })

  it('validates normalized international numbers', () => {
    expect(isValidWhatsApp('923001234567')).toBe(true)
    expect(isValidWhatsApp('03001234567')).toBe(false)
    expect(isValidWhatsApp('12345')).toBe(false)
  })

  it('builds wa.me links with optional encoded text', () => {
    expect(buildWhatsAppLink('0300 1234567')).toBe('https://wa.me/923001234567')
    expect(buildWhatsAppLink('03001234567', 'Hello there')).toBe(
      'https://wa.me/923001234567?text=Hello%20there',
    )
  })

  it('generates passenger, driver and trip safety share messages', () => {
    const ride = {
      pickup_area: 'F-10 Markaz',
      university: 'Bahria University',
      dateText: 'Thu, 10 Dec',
      timeText: '8:00 AM',
    }

    const pMsg = passengerMessage({ driverName: 'Hamza', passengerName: 'Abdul', ride, seats: '1 seat' })
    expect(pMsg).toContain('Hi Hamza, this is Abdul.')
    expect(pMsg).toContain('F-10 Markaz')

    const dMsg = driverMessage({ passengerName: 'Abdul', driverName: 'Hamza', ride, seats: '1 seat' })
    expect(dMsg).toContain('Hi Abdul, this is Hamza.')
    expect(dMsg).toContain('Your seat is confirmed')

    const share = shareTripMessage({
      driverName: 'Hamza',
      vehicle: 'Honda City',
      route: 'F-10 -> Bahria University',
      departureText: '8:00 AM',
    })
    expect(share).toContain('Vehicle: Honda City')
    expect(share).toContain('Route: F-10 -> Bahria University')
  })
})