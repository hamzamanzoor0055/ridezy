import { useCallback, useEffect, useState } from 'react'
import { getDrivingRoute } from '@/utils/routing'

/** Returns `value` only after it has stopped changing for `delay` ms. */
export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])

  return debounced
}

/**
 * Runs `load` whenever anything in `deps` changes.
 * Returns { data, loading, error, reload }. `reload` runs it again on demand —
 * after a booking changes, for instance.
 */
export function useLoad(load, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [run, setRun] = useState(0)

  useEffect(() => {
    let active = true
    setState((current) => ({ ...current, loading: true, error: null }))
    Promise.resolve()
      .then(load)
      .then(
        (data) => active && setState({ data, loading: false, error: null }),
        (error) => active && setState({ data: null, loading: false, error }),
      )
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, run])

  const reload = useCallback(() => setRun((current) => current + 1), [])

  return { ...state, reload }
}

/** Sets document.title to "<title> · Ridezy". */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Ridezy` : 'Ridezy — Every Journey Starts Together.'
  }, [title])
}

/**
 * Driving route between two [lat, lng] points, optionally bending through
 * waypoints ({ lat, lng } passenger stops) through the free OSRM API. Either
 * anchor may be null; the result is null while loading / when unavailable.
 * The effect is keyed on the coordinates as strings so fresh array objects
 * never retrigger a fetch.
 */
export function useDrivingRoute(start, end, waypoints = []) {
  const [route, setRoute] = useState(null)
  const startKey = start?.join(',') ?? ''
  const endKey = end?.join(',') ?? ''
  const waypointKey = waypoints.map((waypoint) => `${waypoint.lat},${waypoint.lng}`).join(';')

  useEffect(() => {
    if (!start || !end) {
      setRoute(null)
      return undefined
    }
    let active = true
    setRoute(null)
    getDrivingRoute(start, end, waypoints).then((next) => {
      if (active) setRoute(next)
    })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startKey, endKey, waypointKey])

  return route
}
