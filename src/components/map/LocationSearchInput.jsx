import { useEffect, useId, useRef, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import { searchPlaces } from '@/lib/geocode'
import { cx } from '@/lib/format'
import { Spinner } from '@/components/ui/States'

const DEBOUNCE_MS = 350

/**
 * Text input with live OpenStreetMap place suggestions (InDrive style).
 * Controlled: `value` / `onChange(text)`. Picking a suggestion calls
 * `onSelect({ lat, lng, label, name })`.
 */
export default function LocationSearchInput({
  label,
  value,
  onChange,
  onSelect,
  placeholder,
  hint,
  error,
  required = false,
  optional = false,
}) {
  const id = useId()
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [searched, setSearched] = useState(false)
  const rootRef = useRef(null)
  // Only text typed by the user triggers a search — not values set by a pick
  // or by the locate button.
  const typed = useRef(false)

  useEffect(() => {
    if (!typed.current) return undefined
    const query = (value || '').trim()
    if (query.length < 2) {
      setResults([])
      setSearched(false)
      setLoading(false)
      return undefined
    }
    const controller = new AbortController()
    setLoading(true)
    const timer = setTimeout(async () => {
      const found = await searchPlaces(query, controller.signal)
      if (controller.signal.aborted) return
      setResults(found)
      setSearched(true)
      setLoading(false)
      setOpen(true)
    }, DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [value])

  useEffect(() => {
    const close = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const pick = (place) => {
    typed.current = false
    setOpen(false)
    setResults([])
    onChange(place.label)
    onSelect?.(place)
  }

  return (
    <div ref={rootRef} className="relative">
      <label htmlFor={id} className="label">
        {label}
        {required && (
          <span className="ml-0.5 text-rose-500" aria-hidden="true">
            *
          </span>
        )}
        {optional && <span className="ml-1.5 text-xs font-medium text-ink-faint">(optional)</span>}
      </label>
      <div className="relative">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          autoComplete="off"
          className={cx('input pl-9 pr-9', error && 'input-error')}
          placeholder={placeholder}
          value={value}
          aria-invalid={error ? 'true' : undefined}
          aria-autocomplete="list"
          aria-expanded={open}
          onChange={(event) => {
            typed.current = true
            onChange(event.target.value)
          }}
          onFocus={() => results.length && setOpen(true)}
          onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
        />
        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            <Spinner size={15} />
          </span>
        )}
      </div>

      {open && (results.length > 0 || (searched && !loading)) && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-[1000] mt-1 max-h-72 overflow-auto rounded-xl border border-line bg-surface py-1 shadow-card"
        >
          {results.length === 0 && <li className="px-3.5 py-2.5 text-sm text-ink-faint">No places found.</li>}
          {results.map((place) => (
            <li key={place.id} role="option" aria-selected="false">
              <button
                type="button"
                onClick={() => pick(place)}
                className="flex w-full items-start gap-2.5 px-3.5 py-2 text-left hover:bg-accent-tint"
              >
                <MapPin size={15} className="mt-0.5 shrink-0 text-teal-text" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{place.name}</span>
                  {place.subtitle && <span className="block truncate text-xs text-ink-faint">{place.subtitle}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : (
        hint && <p className="hint">{hint}</p>
      )}
    </div>
  )
}
