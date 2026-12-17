import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, CircleAlert, GraduationCap, Search, X } from 'lucide-react'
import { cx } from '@/lib/format'
import { getCampusEntry } from '@/data/locations'

/** Normalise punctuation and hyphens so "bahria e8" matches "Bahria University — E-8 Campus". */
function normalizeSearch(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[—–\-().,/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function matchesQuery(option, query) {
  if (!query) return true
  const fullQuery = getCampusEntry(option)?.query
  const searchable = fullQuery ? `${option} ${fullQuery}` : option
  const raw = searchable.toLowerCase()
  const qRaw = query.toLowerCase().trim()
  if (raw.includes(qRaw)) return true

  const normOption = normalizeSearch(searchable)
  const normCompact = normOption.replace(/\s+/g, '')
  const tokens = normalizeSearch(query).split(' ').filter(Boolean)
  return tokens.every((token) => normOption.includes(token) || normCompact.includes(token))
}

/**
 * Searchable dark-obsidian dropdown for choosing a university / campus.
 * Preserves legacy university strings (e.g. "Bahria University Islamabad")
 * without blanking them out so existing users can smoothly switch campuses.
 */
export default function UniversitySelect({
  id,
  label,
  required,
  optional,
  placeholder = 'Select your university',
  options = [],
  value = '',
  onChange,
  disabled = false,
  error,
  hint,
  allowAll = false,
  allLabel = 'All universities',
  className,
}) {
  const autoId = useId()
  const inputId = id ?? autoId
  const rootRef = useRef(null)
  const searchRef = useRef(null)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlightIndex, setHighlightIndex] = useState(0)

  const isLegacyValue = Boolean(value) && !options.includes(value)

  const filtered = useMemo(() => {
    const list = options.filter((opt) => matchesQuery(opt, query))
    if (allowAll && (!query.trim() || matchesQuery(allLabel, query))) {
      return [{ value: '', label: allLabel, isAll: true }, ...list.map((name) => ({ value: name, label: name }))]
    }
    return list.map((name) => ({ value: name, label: name }))
  }, [options, query, allowAll, allLabel])

  useEffect(() => {
    if (!open) return undefined
    const raf = requestAnimationFrame(() => searchRef.current?.focus())
    const onPointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    setHighlightIndex(0)
  }, [query, open])

  const handleSelect = (nextValue) => {
    onChange?.(nextValue)
    setOpen(false)
    setQuery('')
  }

  const handleSearchKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlightIndex((i) => (filtered.length === 0 ? 0 : (i + 1) % filtered.length))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlightIndex((i) => (filtered.length === 0 ? 0 : (i - 1 + filtered.length) % filtered.length))
    } else if (event.key === 'Enter' && filtered[highlightIndex]) {
      event.preventDefault()
      handleSelect(filtered[highlightIndex].value)
    }
  }

  const displayText = value || (allowAll ? allLabel : placeholder)
  const isPlaceholder = !value && !allowAll

  return (
    <div ref={rootRef} className={cx('relative', className)}>
      {label && (
        <label htmlFor={inputId} className="label">
          {label}
          {required && (
            <span className="ml-0.5 text-rose-500" aria-hidden="true">
              *
            </span>
          )}
          {optional && <span className="ml-1.5 text-xs font-medium text-ink-faint">(optional)</span>}
        </label>
      )}

      <button
        id={inputId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        onClick={() => {
          if (!disabled) setOpen((current) => !current)
        }}
        className={cx(
          'input flex items-center justify-between gap-2 text-left',
          open && 'border-emerald-500/70 ring-2 ring-emerald-500/20',
          error && 'input-error',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span className={cx('truncate', isPlaceholder ? 'text-ink-faint' : 'text-ink')}>
          {displayText}
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={cx('shrink-0 text-ink-faint transition-transform duration-150', open && 'rotate-180 text-emerald-500')}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Search universities"
          className="absolute right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-2xl border border-line bg-surface shadow-pop animate-pop-in dark:border-white/[0.1] dark:bg-[#09090b]"
        >
          {/* Search box */}
          <div className="flex items-center gap-2 border-b border-line px-3 py-2.5 dark:border-white/[0.08] dark:bg-[#121215]">
            <Search size={15} className="shrink-0 text-ink-faint" aria-hidden="true" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search campus (e.g. Bahria E-8, NUST, H-11)…"
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-ink-faint hover:bg-elevated hover:text-ink"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>

          {isLegacyValue && (
            <div className="border-b border-amber-500/20 bg-amber-500/10 px-3.5 py-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
              Current: <span className="font-bold">{value}</span> — pick your exact campus below to update.
            </div>
          )}

          {/* Options list */}
          <ul role="listbox" className="max-h-60 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs text-ink-faint">
                No campuses match &ldquo;{query}&rdquo;.
              </li>
            ) : (
              filtered.map((item, idx) => {
                const selected = item.value === value
                const active = idx === highlightIndex
                return (
                  <li key={item.isAll ? '__all__' : item.value} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightIndex(idx)}
                      onClick={() => handleSelect(item.value)}
                      className={cx(
                        'flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors',
                        selected
                          ? 'bg-emerald-500/15 font-bold text-emerald-600 dark:text-emerald-400'
                          : active
                            ? 'bg-elevated text-ink dark:bg-white/[0.06]'
                            : 'text-ink-soft hover:bg-elevated hover:text-ink dark:hover:bg-white/[0.06]',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {!item.isAll && (
                          <GraduationCap
                            size={14}
                            aria-hidden="true"
                            className={cx('shrink-0', selected ? 'text-emerald-500' : 'text-ink-faint')}
                          />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {selected && <Check size={15} className="shrink-0 text-emerald-500" aria-hidden="true" />}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}

      {error ? (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          <CircleAlert size={14} className="mt-px shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : isLegacyValue ? (
        <p className="hint text-amber-600 dark:text-amber-400">
          Legacy campus saved — you can switch to your exact campus (e.g. E-8 or H-11) anytime.
        </p>
      ) : null}
    </div>
  )
}
