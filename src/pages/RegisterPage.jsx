import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { REQUIRE_UNI_EMAIL, UNI_EMAIL_PATTERN } from '@/lib/config'
import { describeError } from '@/lib/errors'
import { usePageTitle } from '@/hooks'
import Logo from '@/components/ui/Logo'
import { PasswordField, TextField } from '@/components/ui/Field'
import CampusFields from '@/components/ui/CampusFields'
import { Spinner } from '@/components/ui/States'
import GoogleButton from '@/components/auth/GoogleButton'
import { isValidWhatsApp, normalizeWhatsApp } from '@/lib/whatsapp'
import { getUniversities } from '@/data/locations'

const INITIAL = {
  full_name: '',
  email: '',
  whatsapp_number: '',
  password: '',
  confirm: '',
  city: '',
  university: '',
}

function validate(values) {
  const errors = {}
  const trimmedEmail = values.email.trim()
  if (!values.full_name.trim()) errors.full_name = 'Please tell us your name.'
  if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.'
  } else if (REQUIRE_UNI_EMAIL && !UNI_EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please use a university email ending in .edu or .edu.pk.'
  }
  if (!isValidWhatsApp(normalizeWhatsApp(values.whatsapp_number)))
    errors.whatsapp_number = 'Enter a valid WhatsApp number, e.g. 923001234567.'
  if (values.password.length < 8) errors.password = 'Use at least 8 characters.'
  if (values.confirm !== values.password) errors.confirm = 'Passwords do not match.'
  if (!values.city) errors.city = 'Select your city.'
  if (!values.university) errors.university = 'Select your university.'
  return errors
}

function Divider({ label }) {
  return (
    <div className="my-6 flex items-center gap-3" aria-hidden="true">
      <span className="h-px flex-1 bg-line" />
      <span className="text-xs font-semibold tracking-wide text-ink-faint uppercase">{label}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}

export default function RegisterPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  usePageTitle('Sign up')

  // Same redirect target ProtectedRoute would have used.
  const from = location.state?.from ?? '/rides'

  const [values, setValues] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmationEmail, setConfirmationEmail] = useState(null)

  // Already signed in? Straight to the feed.
  if (!loading && user) return <Navigate to={from} replace />

  const update = (patch) => {
    setValues((current) => ({ ...current, ...patch }))
    setErrors((current) => {
      if (!Object.keys(patch).some((key) => current[key])) return current
      const next = { ...current }
      for (const key of Object.keys(patch)) delete next[key]
      return next
    })
  }

  // Switching cities may leave the university dangling — clear it if so.
  const handleCityChange = (city) => {
    const keepUniversity = getUniversities(city).includes(values.university)
    update(keepUniversity ? { city } : { city, university: '' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    if (!isSupabaseConfigured) {
      setFormError('Supabase is not configured yet — copy .env.example to .env and add your project keys.')
      return
    }

    setSubmitting(true)
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        // These keys match handle_new_user() in supabase/schema.sql, so the
        // profile row arrives fully onboarded on the trigger's insert.
        data: {
          full_name: values.full_name.trim(),
          whatsapp_number: normalizeWhatsApp(values.whatsapp_number),
          city: values.city,
          university: values.university,
        },
      },
    })
    setSubmitting(false)

    if (signUpError) {
      setFormError(describeError(signUpError, 'Could not create your account. Please try again.'))
      return
    }

    if (data.session) {
      // Email confirmation disabled: signed in right away.
      toast.show('Welcome to Ridezy!', 'success')
      navigate('/rides', { replace: true })
    } else {
      // Email confirmation enabled: ask them to verify before logging in.
      setConfirmationEmail(values.email.trim())
    }
  }

  if (confirmationEmail) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <div className="card flex flex-col items-center p-8 text-center sm:p-10">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-accent-tint text-teal-text">
            <Mail size={26} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-xl font-extrabold text-ink">Check your inbox</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            We sent a confirmation link to <span className="font-bold text-ink">{confirmationEmail}</span>. Confirm
            your email, then log in to start riding.
          </p>
          <Link to="/login" className="btn btn-primary mt-6 w-full">
            Go to login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-col items-center text-center">
        <Logo size="lg" />
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-ink">Create your account</h1>
        <p className="mt-1.5 text-sm text-ink-soft">Join your campus carpooling community in a minute.</p>
      </div>

      <div className="card p-6 sm:p-8">
        <GoogleButton />
        <Divider label="or sign up with email" />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <TextField
            label="Full name"
            required
            autoComplete="name"
            placeholder="e.g. Muhammad Ahmed"
            value={values.full_name}
            onChange={(event) => update({ full_name: event.target.value })}
            error={errors.full_name}
          />
          <TextField
            label="Email"
            required
            type="email"
            icon={Mail}
            autoComplete="email"
            placeholder="you@university.edu.pk"
            value={values.email}
            onChange={(event) => update({ email: event.target.value })}
            error={errors.email}
            hint={
              REQUIRE_UNI_EMAIL
                ? 'A university email ending in .edu or .edu.pk is required.'
                : values.email.trim() && /^\S+@\S+\.\S+$/.test(values.email.trim()) && !UNI_EMAIL_PATTERN.test(values.email.trim())
                  ? 'Other emails are allowed, but your account will show as unverified. Use a .edu or .edu.pk email for the Verified Student badge.'
                  : 'Use your university email (.edu or .edu.pk) to get the Verified Student badge. Other emails are allowed (unverified).'
            }
          />
          <TextField
            label="WhatsApp number"
            required
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="923001234567"
            value={values.whatsapp_number}
            onChange={(event) => update({ whatsapp_number: event.target.value })}
            error={errors.whatsapp_number}
            hint="International format without +, e.g. 923001234567. Local 03xx numbers work too."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordField
              label="Password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={values.password}
              onChange={(event) => update({ password: event.target.value })}
              error={errors.password}
            />
            <PasswordField
              label="Confirm password"
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={values.confirm}
              onChange={(event) => update({ confirm: event.target.value })}
              error={errors.confirm}
            />
          </div>
          <CampusFields
            city={values.city}
            university={values.university}
            onCityChange={handleCityChange}
            onUniversityChange={(university) => update({ university })}
            errors={errors}
          />
          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:text-rose-400"
            >
              {formError}
            </p>
          )}
          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size={16} />
                Creating account…
              </>
            ) : (
              'Create account'
            )}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="font-bold text-teal-text hover:underline">
          Log in
        </Link>
      </p>
    </div>
  )
}
