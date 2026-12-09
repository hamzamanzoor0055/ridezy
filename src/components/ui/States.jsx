import { AlertTriangle, LoaderCircle, MapPin } from 'lucide-react'
import { cx } from '@/lib/format'

export function Spinner({ size = 18, className }) {
  return <LoaderCircle size={size} className={cx('animate-spin', className)} aria-hidden="true" />
}

/** Full-page loader shown while the session is being restored. */
export function FullScreenLoader({ label = 'Loading Ridezy…' }) {
  return (
    <div className="grid min-h-screen place-items-center bg-page" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-teal text-navy shadow-[0_12px_32px_-12px_rgba(41,199,181,0.9)]">
          <Spinner size={26} className="text-navy" />
        </span>
        <p className="text-sm font-semibold text-ink-soft">{label}</p>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon = MapPin, title, description, action, className }) {
  return (
    <div
      className={cx(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-14 text-center',
        className,
      )}
    >
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-accent-tint text-teal-text">
        <Icon size={26} strokeWidth={1.9} aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-soft">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry, className }) {
  return (
    <div
      role="alert"
      className={cx(
        'flex flex-col items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5 sm:flex-row sm:items-center',
        className,
      )}
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
        <AlertTriangle size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">Something went wrong</p>
        <p className="mt-0.5 text-sm break-words text-ink-soft">{message}</p>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

/** Placeholder card shown while a list loads. */
export function SkeletonCard({ className }) {
  return (
    <div className={cx('card space-y-4 p-5', className)} aria-hidden="true">
      <div className="flex items-center gap-3">
        <span className="skeleton h-10 w-10 rounded-full" />
        <span className="space-y-2">
          <span className="skeleton block h-3.5 w-36 rounded" />
          <span className="skeleton block h-3 w-24 rounded" />
        </span>
      </div>
      <span className="skeleton block h-3.5 w-3/4 rounded" />
      <span className="skeleton block h-3 w-1/2 rounded" />
      <div className="flex gap-2">
        <span className="skeleton h-8 w-24 rounded-lg" />
        <span className="skeleton h-8 w-24 rounded-lg" />
        <span className="skeleton h-8 w-20 rounded-lg" />
      </div>
    </div>
  )
}
