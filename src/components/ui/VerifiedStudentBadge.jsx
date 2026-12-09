import { BadgeCheck } from 'lucide-react'
import { cx } from '@/lib/format'

/**
 * Emerald verified checkmark shown next to a student's name when the database
 * marks their profile `is_edu_verified = true` (confirmed .edu / .edu.pk email).
 */
export default function VerifiedStudentBadge({ verified = false, size = 15, className }) {
  if (!verified) return null
  return (
    <span
      title="Verified University Email"
      aria-label="Verified University Email"
      className={cx('inline-flex shrink-0 items-center text-emerald-500 dark:text-emerald-400', className)}
    >
      <BadgeCheck size={size} strokeWidth={2.3} aria-hidden="true" />
    </span>
  )
}
