import { useState } from 'react'
import { UserRound } from 'lucide-react'
import { cx, initials } from '@/lib/format'

/** A profile photo, falling back to initials, then to a neutral silhouette. */
export default function Avatar({ src, name = '', size = 40, className }) {
  const [failed, setFailed] = useState(false)

  return (
    <span
      className={cx(
        'inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-accent-tint font-bold text-teal-text ring-2 ring-line select-none',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
      aria-hidden="true"
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : initials(name) ? (
        initials(name)
      ) : (
        <UserRound size={Math.round(size * 0.55)} strokeWidth={1.8} />
      )}
    </span>
  )
}
