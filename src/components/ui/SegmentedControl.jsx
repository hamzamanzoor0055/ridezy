import { cx } from '@/lib/format'

/**
 * A segmented toggle: one option is always selected.
 * `options` is [{ value, label, icon? }].
 */
export default function SegmentedControl({ options, value, onChange, label, className, stretch = false }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cx('rounded-xl bg-elevated p-1', stretch ? 'flex' : 'inline-flex', className)}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cx(
              'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-all duration-150',
              stretch && 'flex-1',
              active
                ? 'bg-surface text-ink shadow-sm ring-1 ring-line'
                : 'text-ink-soft hover:text-ink',
            )}
          >
            {option.icon && <option.icon size={16} strokeWidth={2.4} aria-hidden="true" />}
            {option.label}
            {option.count !== undefined && option.count > 0 && (
              <span
                className={cx(
                  'rounded-full px-1.5 text-[11px] font-bold tabular-nums',
                  active ? 'bg-accent-tint text-teal-text' : 'bg-line/60 text-ink-soft',
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
