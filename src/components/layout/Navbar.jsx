import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Calendar, ChevronDown, LogOut, Menu, Plus, Search, UserRound, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import Logo from '@/components/ui/Logo'
import ThemeToggle from '@/components/ui/ThemeToggle'
import Avatar from '@/components/ui/Avatar'
import NotificationBell from '@/components/layout/NotificationBell'
import { cx } from '@/lib/format'

const NAV_LINKS = [
  { to: '/rides', label: 'Ride Feed', icon: Search },
  { to: '/my-rides', label: 'My Rides', icon: Calendar },
]

const MOBILE_NAV_LINKS = [
  { to: '/rides', label: 'Ride Feed', icon: Search },
  { to: '/post-ride', label: 'Post a Ride', icon: Plus },
  { to: '/my-rides', label: 'My Rides', icon: Calendar },
]

/** Signed-in: avatar → Profile / Logout. */
function ProfileMenu() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const menuRef = useRef(null)

  const name =
    profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || 'Your account'

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex items-center gap-2 rounded-xl border border-transparent p-1 pr-1.5 transition-colors hover:border-line hover:bg-elevated"
      >
        <Avatar
          src={profile?.avatar_url ?? user?.user_metadata?.avatar_url}
          name={name}
          size={34}
          className="ring-transparent"
        />
        <span className="hidden max-w-[9rem] truncate text-sm font-semibold text-ink sm:block">
          {name.split(' ')[0]}
        </span>
        <ChevronDown
          size={16}
          className={cx('text-ink-faint transition-transform duration-200', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account"
          className="card absolute right-0 z-50 mt-2 w-60 p-1.5 shadow-pop animate-pop-in"
        >
          <div className="border-b border-line px-3 py-2.5">
            <p className="truncate text-sm font-bold text-ink">{name}</p>
            <p className="truncate text-xs text-ink-faint">{user?.email}</p>
          </div>
          <NavLink
            to="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cx(
                'mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-accent-tint text-teal-text' : 'text-ink-soft hover:bg-elevated hover:text-ink',
              )
            }
          >
            <UserRound size={17} aria-hidden="true" />
            Profile
          </NavLink>
          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-elevated disabled:opacity-60 dark:text-rose-400"
          >
            <LogOut size={17} aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Logout'}
          </button>
        </div>
      )}
    </div>
  )
}

export default function Navbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const signOutEverywhere = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-xl dark:border-white/[0.08] dark:bg-zinc-950/80">
      <nav className="relative mx-auto flex h-16 max-w-[96rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8" aria-label="Main">
        <Logo to={user ? '/rides' : '/'} />

        {user ? (
          <>
            <div className="hidden items-center gap-1.5 md:flex">
              {NAV_LINKS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cx(
                      'flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
                      isActive
                        ? 'bg-accent-tint text-teal-text ring-1 ring-inset ring-accent/25'
                        : 'text-ink-soft hover:bg-elevated hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={16}
                        strokeWidth={isActive ? 2.5 : 2.1}
                        aria-hidden="true"
                      />
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              <Link to="/post-ride" className="btn btn-primary btn-sm hidden md:inline-flex">
                <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
                Post a Ride
              </Link>
              <NotificationBell userId={user.id} />
              <ThemeToggle />
              <div className="hidden md:block">
                <ProfileMenu />
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen((current) => !current)}
                aria-expanded={mobileOpen}
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface text-ink-soft hover:text-ink md:hidden"
              >
                {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link to="/login" className="btn btn-ghost hidden sm:inline-flex">
              Login
            </Link>
            <Link to="/register" className="btn btn-primary">
              Sign Up
            </Link>
          </div>
        )}
      </nav>

      {user && mobileOpen && (
        <div className="border-t border-line bg-surface animate-fade-in md:hidden">
          <div className="space-y-1 px-4 py-3">
            {MOBILE_NAV_LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                    isActive ? 'bg-accent-tint text-teal-text' : 'text-ink-soft hover:bg-elevated hover:text-ink',
                  )
                }
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <Link to="/profile" className="btn btn-outline">
                <UserRound size={16} aria-hidden="true" />
                Profile
              </Link>
              <button type="button" className="btn btn-danger" onClick={signOutEverywhere}>
                <LogOut size={16} aria-hidden="true" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
