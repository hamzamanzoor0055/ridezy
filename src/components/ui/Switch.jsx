import { cx } from '@/lib/format'

/**
 * Accessible on/off switch (role="switch"). Controlled: pass `checked` and
 * receive the next boolean on `onChange`. Colours come from the theme tokens,
 * so it reads correctly in light and dark mode unchanged.
 */
export default function Switch({ checked, onChange, label, description, disabled = false, className }) {
  return (
    <div className={cx('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{label}</p>
        {description && <p className="mt-1 text-xs leading-relaxed text-ink-soft">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60',
          checked ? 'border-accent bg-accent' : 'border-line bg-elevated',
        )}
      >
        <span
          aria-hidden="true"
          className={cx(
            'absolute top-1/2 left-1 h-4.5 w-4.5 -translate-y-1/2 rounded-full shadow-sm transition-transform duration-200',
            checked ? 'translate-x-4.5 bg-on-accent' : 'translate-x-0 bg-surface ring-1 ring-line',
          )}
        />
      </button>
    </div>
  )
}
