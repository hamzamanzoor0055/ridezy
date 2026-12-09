import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import Logo from '@/components/ui/Logo'

export default function Footer() {
  const { user } = useAuth()

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-10 text-center sm:flex-row sm:justify-between sm:px-6 sm:text-left lg:px-8">
        <div>
          <Logo size="sm" to={user ? '/rides' : '/'} />
          <p className="mt-3 text-sm text-ink-soft">Every Journey Starts Together.</p>
        </div>
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium text-ink-soft" aria-label="Footer">
          <a href="/#how-it-works" className="transition-colors hover:text-ink">
            How it works
          </a>
          <a href="/#features" className="transition-colors hover:text-ink">
            Features
          </a>
          <Link to="/rides" className="transition-colors hover:text-ink">
            Find a ride
          </Link>
          <Link to="/post-ride" className="transition-colors hover:text-ink">
            Post a ride
          </Link>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-ink-faint sm:px-6 lg:px-8">
          © {new Date().getFullYear()} Ridezy. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
