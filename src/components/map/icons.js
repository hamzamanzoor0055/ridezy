import L from 'leaflet'

// Plain divIcon markup instead of Leaflet's default PNG pins: nothing to
// resolve through the bundler, crisp at any zoom, and themeable with CSS.

const pin = (fill, dot) => `
  <svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44" class="map-pin" aria-hidden="true">
    <path d="M17 1.5C8.5 1.5 1.7 8.3 1.7 16.8c0 12 15.3 25.4 15.3 25.4s15.3-13.4 15.3-25.4C32.3 8.3 25.5 1.5 17 1.5z" fill="${fill}" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="17" cy="17" r="6" fill="${dot}"/>
  </svg>`

const stopPin = (fill, badge, number) => `
  <svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44" class="map-pin" aria-hidden="true">
    <path d="M17 1.5C8.5 1.5 1.7 8.3 1.7 16.8c0 12 15.3 25.4 15.3 25.4s15.3-13.4 15.3-25.4C32.3 8.3 25.5 1.5 17 1.5z" fill="${fill}" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="17" cy="17" r="8" fill="${badge}"/>
    <text x="17" y="20.7" text-anchor="middle" font-family="inherit" font-size="11" font-weight="700" fill="${fill}">${number}</text>
  </svg>`

const marker = (html, iconSize, iconAnchor, popupAnchor) =>
  L.divIcon({ className: 'ridezy-marker', html, iconSize, iconAnchor, popupAnchor })

/** A ride's pickup point on the map. */
export const ridePinIcon = marker(pin('#29C7B5', '#101827'), [34, 44], [17, 43], [0, -38])

/** The pin a driver drags when posting a ride. */
export const pickerPinIcon = marker(pin('#101827', '#29C7B5'), [34, 44], [17, 43], [0, -38])

/**
 * An accepted passenger's pickup stop on the route — amber badge with the
 * stop's order number, clearly distinct from the driver's teal pin.
 */
export const passengerStopIcon = (number) => marker(stopPin('#101827', '#F59E0B', number), [34, 44], [17, 43], [0, -38])

/** Where the browser says the current user is. */
export const userIcon = L.divIcon({
  className: 'ridezy-marker',
  html: '<span class="user-location-ring"></span><span class="user-location-dot"></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

const flagPin = (fill) => `
  <svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44" class="map-pin" aria-hidden="true">
    <path d="M17 1.5C8.5 1.5 1.7 8.3 1.7 16.8c0 12 15.3 25.4 15.3 25.4s15.3-13.4 15.3-25.4C32.3 8.3 25.5 1.5 17 1.5z" fill="${fill}" stroke="#ffffff" stroke-width="2.2"/>
    <path d="M11.5 10v14" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
    <path d="M12.5 10.5h10l-3 3.8 3 3.8h-10z" fill="#ffffff"/>
  </svg>`

/** Where the driver leaves from — green. */
export const driverStartIcon = marker(pin('#16A34A', '#ffffff'), [34, 44], [17, 43], [0, -38])

/** The university / destination — red flag. */
export const destinationIcon = marker(flagPin('#DC2626'), [34, 44], [17, 43], [0, -38])

/** A ride's pin while its card is hovered or selected: larger, raised, emerald glow. */
export const ridePinActiveIcon = marker(
  `<div style="transform:scale(1.3);transform-origin:50% 100%;filter:drop-shadow(0 4px 10px rgba(16,185,129,.6))">${pin('#10B981', '#09090B')}</div>`,
  [34, 44],
  [17, 43],
  [0, -42],
)
