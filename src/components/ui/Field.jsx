import { useId, useState } from 'react'
import { CircleAlert, Eye, EyeOff, Minus, Plus } from 'lucide-react'
import { cx } from '@/lib/format'

function FieldWrap({ id, label, hint, error, required, optional, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
          {required && (
            <span className="ml-0.5 text-rose-500" aria-hidden="true">
              *
            </span>
          )}
          {optional && <span className="ml-1.5 text-xs font-medium text-ink-faint">(optional)</span>}
        </label>
      )}
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          <CircleAlert size={14} className="mt-px shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  )
}

export function TextField({ label, hint, error, required, optional, icon: Icon, className, id, ...props }) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <FieldWrap id={inputId} label={label} hint={hint} error={error} required={required} optional={optional} className={className}>
      <div className="relative">
        {Icon && (
          <Icon
            size={17}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-faint"
            aria-hidden="true"
          />
        )}
        <input
          id={inputId}
          className={cx('input', Icon && 'pl-10', error && 'input-error')}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
      </div>
    </FieldWrap>
  )
}

/** Password input with a show / hide toggle. */
export function PasswordField({ label, hint, error, required, optional, className, id, ...props }) {
  const autoId = useId()
  const inputId = id ?? autoId
  const [visible, setVisible] = useState(false)

  return (
    <FieldWrap id={inputId} label={label} hint={hint} error={error} required={required} optional={optional} className={className}>
      <div className="relative">
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          autoComplete={props.autoComplete ?? 'current-password'}
          className={cx('input pr-11', error && 'input-error')}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute top-1/2 right-1.5 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink-faint hover:bg-elevated hover:text-ink"
        >
          {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
      </div>
    </FieldWrap>
  )
}

export function SelectField({ label, hint, error, required, optional, placeholder, className, id, children, ...props }) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <FieldWrap id={inputId} label={label} hint={hint} error={error} required={required} optional={optional} className={className}>
      <select
        id={inputId}
        className={cx('input', error && 'input-error')}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {children}
      </select>
    </FieldWrap>
  )
}

export function TextareaField({ label, hint, error, required, optional, className, id, rows = 3, ...props }) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <FieldWrap id={inputId} label={label} hint={hint} error={error} required={required} optional={optional} className={className}>
      <textarea
        id={inputId}
        rows={rows}
        className={cx('input resize-y', error && 'input-error')}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      />
    </FieldWrap>
  )
}

/** Minus / plus counter for seats and similar bounded numbers. */
export function Stepper({ value, min = 1, max = 10, onChange, ariaLabel }) {
  const clamp = (next) => Math.min(max, Math.max(min, next))
  const buttonClass =
    'grid h-10 w-10 place-items-center text-ink-soft transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40'
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center overflow-hidden rounded-xl border border-line bg-field"
    >
      <button type="button" onClick={() => onChange(clamp(Number(value) - 1))} disabled={Number(value) <= min} aria-label="Decrease" className={buttonClass}>
        <Minus size={16} aria-hidden="true" />
      </button>
      <span className="min-w-[3ch] text-center text-sm font-bold text-ink tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={() => onChange(clamp(Number(value) + 1))} disabled={Number(value) >= max} aria-label="Increase" className={buttonClass}>
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
