import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { describeError } from '@/lib/errors'
import { usePageTitle } from '@/hooks'
import Logo from '@/components/ui/Logo'
import { PasswordField, TextField } from '@/components/ui/Field'
import { Spinner } from '@/components/ui/States'
import GoogleButton from '@/components/auth/GoogleButton'

function Divider({ label }) {
  return (
    <div className="my-6 flex items-center gap-3" aria-hidden="true">
      <span className="h-px flex-1 bg-line" />
      <span className="text-xs font-semibold tracking-wide text-ink-faint uppercase">{label}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}

export default function LoginPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  usePageTitle('Log in')

  // ProtectedRoute remembers where the visitor was heading; honour it.
  const from = location.state?.from ?? '/rides'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Already signed in? Straight to the feed.
  if (!loading && user) return <Navigate to={from} replace />

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    if (!isSupabaseConfigured) {
      setError('Supabase is not configured yet — copy .env.example to .env and add your project keys.')
      return
    }
    setSubmitting(true)
    setError(null)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setSubmitting(false)
    if (signInError) {
      setError(describeError(signInError, 'Could not sign you in. Please try again.'))
      return
    }
    navigate(from, { replace: true })
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-col items-center text-center">
        <Logo size="lg" />
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-ink">Welcome back</h1>
        <p className="mt-1.5 text-sm text-ink-soft">Log in to find or post rides on your campus commute.</p>
      </div>

      <div className="card p-6 sm:p-8">
        <GoogleButton />
        <Divider label="or with email" />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <TextField
            label="Email"
            type="email"
            icon={Mail}
            autoComplete="email"
            placeholder="you@university.edu.pk"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <PasswordField
            label="Password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:text-rose-400"
            >
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size={16} />
                Logging in…
              </>
            ) : (
              'Log in'
            )}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-ink-soft">
        New to Ridezy?{' '}
        <Link to="/register" state={location.state} className="font-bold text-teal-text hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}
