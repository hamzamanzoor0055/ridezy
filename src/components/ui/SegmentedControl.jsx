import { cx } from '@/lib/format'

/**
 * A segmented toggle: one option is always selected.
 * `options` is [{ value, label, icon? }].
 */
export default function SegmentedControl({ options, value, onChange, label, className, stretch = false, compact = false }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cx('min-w-0 gap-1 rounded-xl bg-elevated p-1', stretch ? 'flex' : 'inline-flex', className)}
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
              'inline-flex min-w-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-all duration-150',
              compact
                ? 'gap-1 px-2 py-2 text-xs sm:min-w-fit sm:gap-1.5 sm:px-3 sm:text-sm'
                : 'gap-2 px-3.5 py-2 text-sm',
              stretch && (compact ? 'flex-auto' : 'flex-1'),
              active
                ? 'bg-surface text-ink shadow-sm ring-1 ring-line'
                : 'text-ink-soft hover:text-ink',
            )}
          >
            {option.icon && (
              <option.icon
                size={compact ? 14 : 16}
                strokeWidth={2.4}
                className="shrink-0 sm:h-4 sm:w-4"
                aria-hidden="true"
              />
            )}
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
