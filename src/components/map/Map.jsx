import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet'
import { ArrowRight, LocateFixed, Route as RouteIcon } from 'lucide-react'
import { useToast } from '@/context/ToastContext'
import { useDrivingRoute, useLoad } from '@/hooks'
import { formatDistanceKm } from '@/utils/routing'
import { fetchRideStops } from '@/lib/rides'
import { cx, formatDateTime } from '@/lib/format'
import { getCityCenter, getUniversityCoords } from '@/data/locations'
import { destinationIcon, driverStartIcon, passengerStopIcon, pickerPinIcon, ridePinActiveIcon, ridePinIcon, userIcon } from './icons'
import { Spinner } from '@/components/ui/States'

// OpenStreetMap's public tiles: free, no API key. Attribution is required.
export const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
export const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

const GEOLOCATION_OPTIONS = { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 }

let cachedPosition = null

/** Resolves { lat, lng } from the browser, or null if unavailable or refused. Never rejects. */
export function getUserLocation() {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null)
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        cachedPosition = { lat: coords.latitude, lng: coords.longitude }
        resolve(cachedPosition)
      },
      () => resolve(null),
      GEOLOCATION_OPTIONS,
    )
  })
}

/**
 * Leaflet measures its container once, at creation. When the container is
 * later shown, hidden or resized — the mobile list/map toggle, a window
 * resize — it has to be told to measure again.
 */
function useMapResize(onResized) {
  const map = useMap()
  const handler = useRef(onResized)

  useEffect(() => {
    handler.current = onResized
  }, [onResized])

  useEffect(() => {
    const container = map.getContainer()
    if (typeof ResizeObserver === 'undefined') return undefined

    let frame = 0
    const observer = new ResizeObserver(() => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        map.invalidateSize({ animate: false })
        handler.current?.()
      })
    })
    observer.observe(container)
    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
    }
  }, [map])
}

function MapResizer() {
  useMapResize()
  return null
}

/**
 * Map shell. The outer div creates its own stacking context (`isolate`) so
 * Leaflet's internal z-indexes (up to 1000) can never cover the navbar.
 * `className` sizes the wrapper and must include a height.
 */
export function MapBase({ center, zoom = 13, className, mapClassName, scrollWheelZoom = true, children }) {
  return (
    <div className={cx('relative isolate z-0 overflow-hidden rounded-2xl border border-line', className)}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={scrollWheelZoom}
        className={cx('h-full w-full', mapClassName)}
      >
        <TileLayer attribution={ATTRIBUTION} url={TILE_URL} maxZoom={19} />
        <MapResizer />
        {children}
      </MapContainer>
    </div>
  )
}

/**
 * Keeps a discovery map framed on its rides.
 *  - recentres whenever the ride set or the fallback city changes;
 *  - re-frames after a resize, but only if the user has not panned away;
 *  - flies to a ride when `focus` changes (see focusKey).
 */
export function MapController({ bounds, fallback, focus, focusKey }) {
  const map = useMap()
  const movedByUser = useRef(false)
  const fit = useCallback(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: false })
    } else {
      map.setView(fallback, 11, { animate: false })
    }
  }, [map, bounds, fallback])

  const refit = useCallback(() => {
    if (!movedByUser.current) fit()
  }, [fit])

  useMapResize(refit)

  useEffect(() => {
    const markMoved = () => {
      movedByUser.current = true
    }
    map.on('dragstart', markMoved)
    return () => {
      map.off('dragstart', markMoved)
    }
  }, [map])

  useEffect(() => {
    movedByUser.current = false
    fit()
  }, [fit])

  useEffect(() => {
    if (focus) map.flyTo(focus, 15, { duration: 0.7 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, focusKey])
}

/** Recentres the map when `center` changes (MapContainer ignores prop updates). */
function Recenter({ center, zoom }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, zoom, { animate: true })
  }, [map, center[0], center[1], zoom])
  return null
}

/** The browser's idea of where the current user is. */
function UserLocation() {
  const [position, setPosition] = useState(cachedPosition)

  useEffect(() => {
    let active = true
    getUserLocation().then((next) => {
      if (active && next) setPosition(next)
    })
    return () => {
      active = false
    }
  }, [])

  if (!position) return null
  return (
    <Marker position={position} icon={userIcon} zIndexOffset={1000} keyboard={false}>
      <Popup>You are here</Popup>
    </Marker>
  )
}

/** Map-corner button that asks the browser for the user's position. */
export function LocateButton({ onFound, className }) {
  const map = useMap()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const locate = async () => {
    setBusy(true)
    const position = await getUserLocation()
    setBusy(false)
    if (!position) {
      toast.show('Could not find your location. Allow location access for this site and try again.', 'error')
      return
    }
    onFound?.(position)
    map.flyTo(position, 15, { duration: 0.7 })
  }

  return (
    <button
      type="button"
      onClick={locate}
      disabled={busy}
      aria-label="Show my location"
      title="Show my location"
      className={cx(
        'absolute top-3 right-3 z-[900] grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-card transition-colors hover:text-teal-text disabled:opacity-60',
        className,
      )}
    >
      <LocateFixed size={18} className={busy && 'animate-pulse'} aria-hidden="true" />
    </button>
  )
}

function RidePopup({ ride }) {
  return (
    <div className="min-w-[176px]">
      <p className="text-xs font-semibold text-ink-faint">{ride.pickup_area}</p>
      <p className="mt-0.5 text-sm font-bold text-ink">{ride.driver?.full_name || 'Driver'}</p>
      <p className="mt-1 text-xs text-ink-soft">{formatDateTime(ride.departure_time)}</p>
      <Link
        to={`/rides/${ride.id}`}
        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-teal-text hover:underline"
      >
        View details
        <ArrowRight size={13} aria-hidden="true" />
      </Link>
    </div>
  )
}

// Brand emerald works as a road-route colour on both light and dark tiles
// (the dark-mode tile filter only affects the tile pane, not vectors).
const ROUTE_PATH_OPTIONS = {
  color: '#10b981',
  weight: 4,
  opacity: 0.9,
  lineCap: 'round',
  lineJoin: 'round',
}

/** "12.4 km • ~25 mins" pill for the driving-route overlay. Not interactive, so the map under it stays draggable. */
function RouteBadge({ route }) {
  const km = formatDistanceKm(route.distanceKm)
  if (!km) return null
  return (
    <div
      className="pointer-events-none absolute bottom-3 left-3 z-[900] flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1.5 text-xs font-bold text-ink shadow-card ring-1 ring-line"
      aria-label={`Driving route: ${km} kilometres, about ${route.durationMins} minutes`}
    >
      <RouteIcon size={13} className="text-teal-text" aria-hidden="true" />
      <span className="tabular-nums">
        {km} km <span className="font-medium text-ink-faint">•</span> ~{route.durationMins} mins
      </span>
    </div>
  )
}

/** Reframes the map on the driving route once it has loaded (ride details page). */
function RouteFitter({ coordinates }) {
  const map = useMap()
  useEffect(() => {
    if (coordinates?.length) {
      map.fitBounds(L.latLngBounds(coordinates), { padding: [40, 40], maxZoom: 15, animate: false })
    }
  }, [map, coordinates])
  return null
}

/**
 * Road route from a ride's pickup pin to its university, bending through the
 * accepted passenger stops, fetched from the free OSRM API. Renders the
 * polyline, a numbered pin per stop, and the distance/ETA pill — nothing at
 * all while loading or when the route is unavailable. `fit` reframes the map
 * on the whole route once it arrives.
 */
function RideRouteOverlay({ ride, fit = false, stops = [], showPoints = false }) {
  const waypoints = useMemo(
    () =>
      stops
        .filter((stop) => Number.isFinite(stop.pickup_lat) && Number.isFinite(stop.pickup_lng))
        .map((stop) => ({ lat: stop.pickup_lat, lng: stop.pickup_lng })),
    [stops],
  )
  const campusPoint = getUniversityCoords(ride.city, ride.university)
  const hasAreaPin = Number.isFinite(ride.pickup_lat) && Number.isFinite(ride.pickup_lng)
  const areaPoint = hasAreaPin ? [ride.pickup_lat, ride.pickup_lng] : null
  const isFromUni = ride.direction === 'from_uni'

  const startPoint = isFromUni ? campusPoint : areaPoint
  const endPoint = isFromUni ? areaPoint : campusPoint

  const route = useDrivingRoute(startPoint, endPoint, waypoints)
  // Straight Start → pickups → Destination line, used until (or if) the road route is unavailable.
  const straight = [startPoint, ...waypoints.map((w) => [w.lat, w.lng]), endPoint].filter(
    (point) => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]),
  )
  if (!route && !showPoints) return null
  return (
    <>
      {route ? (
        <Polyline positions={route.coordinates} pathOptions={ROUTE_PATH_OPTIONS} interactive={false} />
      ) : straight.length >= 2 ? (
        <Polyline
          positions={straight}
          pathOptions={{ ...ROUTE_PATH_OPTIONS, dashArray: '8 8', opacity: 0.7 }}
          interactive={false}
        />
      ) : null}
      {showPoints && areaPoint && (
        <Marker
          position={areaPoint}
          icon={isFromUni ? destinationIcon : driverStartIcon}
          zIndexOffset={700}
        >
          <Popup>
            <div className="min-w-[160px]">
              <p className="text-xs font-semibold text-ink-faint">
                {isFromUni ? 'Drop-off area' : 'Driver start'}
              </p>
              <p className="mt-0.5 text-sm font-bold text-ink">{ride.driver?.full_name || 'Driver'}</p>
              <p className="mt-1 text-xs text-ink-soft">{ride.pickup_area}</p>
            </div>
          </Popup>
        </Marker>
      )}
      {showPoints && Array.isArray(campusPoint) && (
        <Marker
          position={campusPoint}
          icon={isFromUni ? driverStartIcon : destinationIcon}
          zIndexOffset={650}
        >
          <Popup>
            <div className="min-w-[160px]">
              <p className="text-xs font-semibold text-ink-faint">
                {isFromUni ? 'Campus origin' : 'Destination'}
              </p>
              <p className="mt-0.5 text-sm font-bold text-ink">{ride.university}</p>
            </div>
          </Popup>
        </Marker>
      )}
      {stops.map((stop, index) =>
        Number.isFinite(stop.pickup_lat) && Number.isFinite(stop.pickup_lng) ? (
          <Marker
            key={stop.id}
            position={[stop.pickup_lat, stop.pickup_lng]}
            icon={passengerStopIcon(index + 1)}
            zIndexOffset={600}
          >
            <Popup>
              <div className="min-w-[160px]">
                <p className="text-xs font-semibold text-ink-faint">Passenger pickup {index + 1}</p>
                <p className="mt-0.5 text-sm font-bold text-ink">{stop.passenger?.full_name || 'Passenger'}</p>
                {stop.pickup_label && <p className="mt-1 text-xs text-ink-soft">{stop.pickup_label}</p>}
              </div>
            </Popup>
          </Marker>
        ) : null,
      )}
      {fit && <RouteFitter coordinates={route ? route.coordinates : straight} />}
      {route && <RouteBadge route={route} />}
    </>
  )
}

/**
 * Ride Feed map: the user's position plus one clickable pin per filtered ride.
 * `rides` are ride rows with an embedded `driver`. `focus` is { id } or null.
 */
/** Opens the popup of the hovered ride's marker (and closes it again on un-hover). */
function HoverPopup({ hoveredId, markers }) {
  const map = useMap()
  useEffect(() => {
    if (!hoveredId) return undefined
    const marker = markers.current[hoveredId]
    if (!marker) return undefined
    marker.openPopup()
    return () => map.closePopup()
  }, [map, hoveredId, markers])
  return null
}

export default function RideMap({ rides, city, focus, hoveredId = null, onSelect, onUserLocation, className }) {
  const markers = useRef({})
  const center = useMemo(() => getCityCenter(city), [city])

  const bounds = useMemo(() => {
    const points = rides.filter((ride) => Number.isFinite(ride.pickup_lat) && Number.isFinite(ride.pickup_lng))
    return points.length ? L.latLngBounds(points.map((ride) => [ride.pickup_lat, ride.pickup_lng])) : null
  }, [rides])

  const focused = useMemo(
    () => (focus ? rides.find((ride) => ride.id === focus.id) ?? null : null),
    [focus, rides],
  )

  const hovered = useMemo(
    () => (hoveredId ? rides.find((ride) => ride.id === hoveredId) ?? null : null),
    [hoveredId, rides],
  )

  // Hovered ride takes priority for instant preview; otherwise fall back to the clicked/focused ride.
  const previewRide = hovered ?? focused
  const previewDest = previewRide ? getUniversityCoords(previewRide.city, previewRide.university) : null
  const previewStraight =
    previewRide &&
    Number.isFinite(previewRide.pickup_lat) &&
    Number.isFinite(previewRide.pickup_lng) &&
    Array.isArray(previewDest)
      ? [
          [previewRide.pickup_lat, previewRide.pickup_lng],
          previewDest,
        ]
      : null

  return (
    <MapBase center={center} zoom={12} className={className}>
      <MapController
        bounds={bounds}
        fallback={center}
        focus={focused ? [focused.pickup_lat, focused.pickup_lng] : null}
        focusKey={focus ? `${focus.id}:${focus.seq}` : ''}
      />
      <UserLocation />
      <LocateButton onFound={onUserLocation} />
      <HoverPopup hoveredId={hoveredId} markers={markers} />
      {rides.map((ride) =>
        Number.isFinite(ride.pickup_lat) && Number.isFinite(ride.pickup_lng) ? (
          <Marker
            key={ride.id}
            position={[ride.pickup_lat, ride.pickup_lng]}
            ref={(marker) => {
              markers.current[ride.id] = marker
            }}
            icon={hoveredId === ride.id || focused?.id === ride.id ? ridePinActiveIcon : ridePinIcon}
            zIndexOffset={hoveredId === ride.id || focused?.id === ride.id ? 1000 : 0}
            eventHandlers={{ click: () => onSelect?.(ride.id) }}
          >
            <Popup>
              <RidePopup ride={ride} />
            </Popup>
          </Marker>
        ) : null,
      )}
      {/* Instant emerald dashed route preview + highlighted destination marker on hover or click. */}
      {previewStraight && (
        <>
          <Polyline
            positions={previewStraight}
            pathOptions={{ ...ROUTE_PATH_OPTIONS, weight: 3.5, dashArray: '7 7', opacity: 0.8 }}
            interactive={false}
          />
          <Marker position={previewDest} icon={destinationIcon} zIndexOffset={900}>
            <Popup>
              <div className="min-w-[160px]">
                <p className="text-xs font-semibold text-ink-faint">
                  {previewRide.direction === 'from_uni' ? 'Campus origin' : 'Destination'}
                </p>
                <p className="mt-0.5 text-sm font-bold text-ink">{previewRide.university}</p>
              </div>
            </Popup>
          </Marker>
        </>
      )}
      {/* Road route to campus for the ride the user selected / flew to. */}
      {focused && <RideRouteOverlay ride={focused} />}
    </MapBase>
  )
}

/**
 * Read-only map for a single ride: the pickup pin, the road route to campus
 * bending through accepted passenger stops, and a numbered pin per stop.
 * `stops` may be passed in by a caller that already has the bookings (My
 * Rides); otherwise they are fetched here, scoped by row-level security.
 */
export function RideLocationMap({ ride, stops: stopsProp, focus, className }) {
  const center = useMemo(() => [ride.pickup_lat, ride.pickup_lng], [ride.pickup_lat, ride.pickup_lng])
  const { data } = useLoad(async () => {
    if (stopsProp) return { stops: stopsProp }
    const { stops, error } = await fetchRideStops(ride.id)
    if (error) throw error
    return { stops }
  }, [ride.id, stopsProp])
  return (
    <MapBase center={center} zoom={15} className={className}>
      <UserLocation />
      <LocateButton />
      <RideRouteOverlay ride={ride} fit={!focus} showPoints stops={data?.stops ?? []} />
      {focus && (
        <>
          <FlyTo target={focus} />
          <Marker position={[focus.lat, focus.lng]} icon={pickerPinIcon} zIndexOffset={800}>
            <Popup>
              <div className="min-w-[160px]">
                <p className="text-xs font-semibold text-ink-faint">Passenger pickup</p>
                <p className="mt-0.5 text-sm font-bold text-ink">{focus.name || 'Passenger'}</p>
                {focus.label && <p className="mt-1 text-xs text-ink-soft">{focus.label}</p>}
              </div>
            </Popup>
          </Marker>
        </>
      )}
    </MapBase>
  )
}

function ClickCatcher({ onPick }) {
  useMapEvents({
    click: (event) => {
      // Six decimals is about 10 cm — more than enough for a kerbside pickup.
      onPick({
        lat: Number(event.latlng.lat.toFixed(6)),
        lng: Number(event.latlng.lng.toFixed(6)),
      })
    },
  })
  return null
}

/** Flies to 	arget ({ lat, lng, id }) whenever its id changes. */
function FlyTo({ target, zoom = 16 }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], zoom, { duration: 0.8 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, target?.id])
  return null
}

const LOCATE_ERRORS = {
  1: 'Location permission denied. Allow location access in your browser settings and try again.',
  2: 'Your position is unavailable right now. Check GPS / network and try again.',
  3: 'Finding your location timed out. Please try again.',
}

/** "My Location": high-accuracy browser fix ? pin + zoom (via onFound). */
function MyLocationButton({ onFound }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const locate = () => {
    if (!navigator.geolocation) {
      toast.show('Your browser does not support location detection.', 'error')
      return
    }
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false)
        onFound({ lat: Number(coords.latitude.toFixed(6)), lng: Number(coords.longitude.toFixed(6)) })
      },
      (error) => {
        setBusy(false)
        toast.show(LOCATE_ERRORS[error.code] ?? LOCATE_ERRORS[2], 'error')
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }

  return (
    <button
      type="button"
      onClick={locate}
      disabled={busy}
      aria-label="My Location"
      title="My Location"
      className="absolute top-3 right-3 z-[900] flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-bold text-ink-soft shadow-card transition-colors hover:text-teal-text disabled:opacity-80"
    >
      {busy ? <Spinner size={15} /> : <LocateFixed size={16} aria-hidden="true" />}
      {busy ? 'Locating…' : 'My Location'}
    </button>
  )
}

/**
 * Pin picker map. Click/tap to drop the pin, drag to fine-tune. onChange
 * receives { lat, lng } from clicks and drags; onLocated from the My
 * Location button. lyTarget ({ lat, lng, id }) flies the map there.
 */
export function PickupPickerMap({ center, value, onChange, onLocated, flyTarget, className, zoom = 13, pinLabel = 'Your pickup point' }) {
  return (
    <MapBase center={center} zoom={zoom} className={className} mapClassName="map-canvas">
      <Recenter center={center} zoom={zoom} />
      <FlyTo target={flyTarget} />
      <ClickCatcher onPick={onChange} />
      <MyLocationButton onFound={onLocated ?? onChange} />
      {value && (
        <Marker
          position={[value.lat, value.lng]}
          icon={pickerPinIcon}
          draggable
          eventHandlers={{
            dragend: (event) => {
              const { lat, lng } = event.target.getLatLng()
              onChange({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) })
            },
          }}
        >
          <Popup>{pinLabel}</Popup>
        </Marker>
      )}
    </MapBase>
  )
}