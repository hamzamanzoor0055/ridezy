import { Venus } from 'lucide-react'
import { cx } from '@/lib/format'

/**
 * "Female Only" marker for rides the driver opened to female passengers only.
 * Shown on ride cards and the ride details header.
 */
export default function FemaleOnlyBadge({ className }) {
  return (
    <span
      className={cx('chip shrink-0 bg-accent-tint text-teal-text ring-1 ring-inset ring-teal/40', className)}
    >
      <Venus size={13} strokeWidth={2.4} aria-hidden="true" />
      Female Only
    </span>
  )
}
