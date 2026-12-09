import { Ban, Check, CircleCheck, Clock, UserX, Users, X } from 'lucide-react'
import { BOOKING_LABELS, cx } from '@/lib/format'

// One palette for the whole app:
//   green = open / accepted, blue = in progress (pulsing), amber = pending,
//   slate = completed / full / expired, red = cancelled / rejected / no_show.
const GREEN = 'bg-emerald-500/12 text-emerald-700 ring-emerald-500/30 dark:text-emerald-400'
const RED = 'bg-rose-500/10 text-rose-700 ring-rose-500/30 dark:text-rose-400'
const SLATE = 'bg-slate-500/10 text-ink-soft ring-line'

const VARIANTS = {
  pending: { icon: Clock, className: 'bg-amber-500/12 text-amber-700 ring-amber-500/30 dark:text-amber-400' },
  accepted: { icon: Check, className: GREEN },
  rejected: { icon: X, className: RED },
  cancelled: { icon: Ban, className: RED },
  expired: { icon: Clock, className: SLATE },
  no_show: { icon: UserX, className: RED },
  open: { icon: Check, className: GREEN },
  full: { icon: Users, className: SLATE },
  in_progress: { pulse: true, className: 'bg-sky-500/12 text-sky-700 ring-sky-500/30 dark:text-sky-400' },
  completed: { icon: CircleCheck, className: SLATE },
}

/** Pill for a booking status (pending/accepted/rejected/cancelled/expired/no_show) or ride status. */
export default function StatusBadge({ status, label, className }) {
  const variant = VARIANTS[status]
  if (!variant) return null
  const Icon = variant.icon
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset whitespace-nowrap',
        variant.className,
        className,
      )}
    >
      {variant.pulse ? (
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
        </span>
      ) : (
        <Icon size={13} strokeWidth={2.6} aria-hidden="true" />
      )}
      {label ?? BOOKING_LABELS[status] ?? 'Open'}
    </span>
  )
}
