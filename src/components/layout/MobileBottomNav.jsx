import { NavLink, useLocation } from 'react-router-dom'
import { Calendar, CirclePlus, Compass, UserRound } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { cx } from '@/lib/format'

const TABS = [
  { to: '/rides', label: 'Feed', icon: Compass },
  { to: '/post', label: 'Post', icon: CirclePlus },
  { to: '/my-rides', label: 'My Rides', icon: Calendar },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

/**
 * Mobile-only fixed bottom navigation bar (hidden on md+ screens).
 * Rendered only for authenticated users inside the main app shell.
 */
export default function MobileBottomNav() {
  const { user } = useAuth()
  const { pathname } = useLocation()

  if (!user) return null

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-[1050] border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#09090b]/90 md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-4 items-center gap-1 px-2">
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => {
              const active = isActive || (to === '/post' && pathname === '/post-ride')
              return cx(
                'relative flex h-full flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-semibold transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50',
                active
                  ? 'text-teal-text dark:text-emerald-400'
                  : 'text-ink-faint hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200',
              )
            }}
          >
            {({ isActive }) => {
              const active = isActive || (to === '/post' && pathname === '/post-ride')
              return (
                <>
                  <span
                    className={cx(
                      'flex h-7 w-11 items-center justify-center rounded-full transition-colors',
                      active && 'bg-accent-tint dark:bg-emerald-500/15',
                    )}
                  >
                    <Icon size={19} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                  </span>
                  <span className="leading-none">{label}</span>
                </>
              )
            }}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
