import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Car,
  CircleCheck,
  KeyRound,
  Leaf,
  LogOut,
  Mail,
  MapPin,
  Save,
  Star,
  SunMoon,
  UserRound,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { supabase } from '@/lib/supabase'
import { fetchDriverRatings, fetchMyBookings, fetchMyPostedRides, saveMyProfile } from '@/lib/rides'
import { computeCommuterStats } from '@/lib/stats'
import { describeError } from '@/lib/errors'
import { useLoad, usePageTitle } from '@/hooks'
import Avatar from '@/components/ui/Avatar'
import VerifiedStudentBadge from '@/components/ui/VerifiedStudentBadge'
import { PasswordField, TextField } from '@/components/ui/Field'
import CampusFields from '@/components/ui/CampusFields'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { Spinner } from '@/components/ui/States'
import { isValidWhatsApp, normalizeWhatsApp } from '@/lib/whatsapp'
import { getUniversities } from '@/data/locations'

const INITIAL = {
  full_name: '',
  whatsapp_number: '',
  city: '',
  university: '',
  vehicle_model: '',
  vehicle_color: '',
  vehicle_plate: '',
}

const toFormValues = (profile) => ({
  full_name: profile?.full_name ?? '',
  whatsapp_number: profile?.whatsapp_number ?? '',
  city: profile?.city ?? '',
  university: profile?.university ?? '',
  vehicle_model: profile?.vehicle_model ?? '',
  vehicle_color: profile?.vehicle_color ?? '',
  vehicle_plate: profile?.vehicle_plate ?? '',
})

function validate(values) {
  const errors = {}
  if (!values.full_name.trim()) errors.full_name = 'Please tell us your name.'
  if (!isValidWhatsApp(normalizeWhatsApp(values.whatsapp_number)))
    errors.whatsapp_number = 'Enter a valid WhatsApp number, e.g. 923001234567.'
  if (!values.city) errors.city = 'Select your default city.'
  if (!values.university) errors.university = 'Select your default university.'
  return errors
}

function Card({ icon: Icon, title, description, children, className }) {
  return (
    <section className={className ?? 'card p-6'}>
      <div className="flex items-start gap-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-tint text-teal-text">
          <Icon size={19} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-ink-soft">{description}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </section>
  )
}

export default function ProfilePage() {
  const { user, profile, refreshProfile, signOut } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  usePageTitle('Profile')

  const isGoogleUser = user?.app_metadata?.provider === 'google'

  const [values, setValues] = useState(() => toFormValues(profile))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  // Change-password form (email/password users only).
  const [passwords, setPasswords] = useState({ next: '', confirm: '' })
  const [passwordError, setPasswordError] = useState(null)
  const [changingPassword, setChangingPassword] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const { data: summaryData, loading: summaryLoading } = useLoad(async () => {
    if (!user?.id) return null
    const [ratingsRes, bookingsRes, postedRes] = await Promise.all([
      fetchDriverRatings([user.id]),
      fetchMyBookings(user.id),
      fetchMyPostedRides(user.id),
    ])
    return {
      rating: ratingsRes.ratingsByDriver?.[user.id] ?? null,
      bookings: bookingsRes.bookings ?? [],
      rides: postedRes.rides ?? [],
      requestsByRide: postedRes.requestsByRide ?? {},
    }
  }, [user?.id])

  const driverRating = summaryData?.rating ?? null
  const commuterStats = useMemo(
    () =>
      computeCommuterStats({
        rides: summaryData?.rides ?? [],
        bookings: summaryData?.bookings ?? [],
        requestsByRide: summaryData?.requestsByRide ?? {},
      }),
    [summaryData],
  )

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

  const handleSave = async (event) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    const { error } = await saveMyProfile(
      user.id,
      { ...values, full_name: values.full_name.trim(), whatsapp_number: normalizeWhatsApp(values.whatsapp_number) },
      Boolean(profile?.id),
    )
    setSaving(false)

    if (error) {
      setFormError(describeError(error, 'Could not save your profile. Please try again.'))
      return
    }
    await refreshProfile()
    toast.show('Profile updated.', 'success')
  }

  const handleChangePassword = async (event) => {
    event.preventDefault()
    if (passwords.next.length < 8) {
      setPasswordError('Use at least 8 characters.')
      return
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordError('Passwords do not match.')
      return
    }
    setChangingPassword(true)
    setPasswordError(null)
    const { error } = await supabase.auth.updateUser({ password: passwords.next })
    setChangingPassword(false)

    if (error) {
      setPasswordError(describeError(error, 'Could not update your password.'))
      return
    }
    setPasswords({ next: '', confirm: '' })
    toast.show('Password updated.', 'success')
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    navigate('/', { replace: true })
  }

  const displayName = values.full_name.trim() || user?.email || 'Your profile'

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Identity header */}
      <div className="card flex items-center gap-4 p-6">
        <Avatar
          src={profile?.avatar_url ?? user?.user_metadata?.avatar_url}
          name={displayName}
          size={64}
          className="ring-line"
        />
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-ink">
            <span className="truncate">{displayName}</span>
            <VerifiedStudentBadge verified={Boolean(profile?.is_edu_verified)} size={18} />
          </h1>
          <p className="truncate text-sm text-ink-soft">{user?.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="chip">{isGoogleUser ? 'Signed in with Google' : 'Email account'}</span>
            {profile?.is_edu_verified && (
              <span className="inline-flex items-center rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 ring-1 ring-inset ring-emerald-500/25 dark:text-emerald-400">
                Verified Student
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Ratings & Commuter Summary */}
      <section
        aria-label="Ratings and commuter summary"
        className="card mt-6 p-6 dark:border-white/[0.08] dark:bg-[#121215]"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Driver Average Rating */}
          <div className="flex items-center gap-3.5 rounded-xl border border-line bg-elevated/50 p-4 dark:border-white/[0.06] dark:bg-[#09090b]/60">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-500/12 text-amber-500 dark:text-amber-400">
              <Star size={20} className="fill-current" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink-faint">Driver Rating</p>
              {summaryLoading ? (
                <div className="mt-1.5 h-5 w-28 animate-pulse rounded bg-elevated" />
              ) : driverRating && driverRating.count > 0 ? (
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-xl font-extrabold tracking-tight text-ink tabular-nums">
                    ★ {driverRating.average.toFixed(1)}
                  </span>
                  <span className="text-xs font-semibold text-ink-soft tabular-nums">
                    ({driverRating.count} {driverRating.count === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              ) : (
                <p className="mt-0.5 text-sm font-bold text-ink-soft">No ratings yet</p>
              )}
            </div>
          </div>

          {/* Total Completed Rides */}
          <div className="flex items-center gap-3.5 rounded-xl border border-line bg-elevated/50 p-4 dark:border-white/[0.06] dark:bg-[#09090b]/60">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <CircleCheck size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink-faint">Completed Rides</p>
              {summaryLoading ? (
                <div className="mt-1.5 h-5 w-32 animate-pulse rounded bg-elevated" />
              ) : (
                <>
                  <p className="mt-0.5 text-xl font-extrabold tracking-tight text-ink tabular-nums">
                    {commuterStats.totalTrips}
                  </p>
                  <p className="text-xs font-medium text-ink-soft tabular-nums">
                    {commuterStats.driverTrips} Driver · {commuterStats.passengerTrips} Passenger
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Commuter Stats Row */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-elevated/40 px-3.5 py-3 dark:border-white/[0.06] dark:bg-[#09090b]/45">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-ink-faint">Earned (Rs.)</p>
              {summaryLoading ? (
                <div className="mt-1 h-4 w-16 animate-pulse rounded bg-elevated" />
              ) : (
                <p className="truncate text-base font-extrabold text-ink tabular-nums">
                  Rs. {commuterStats.earnedRupees.toLocaleString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-line bg-elevated/40 px-3.5 py-3 dark:border-white/[0.06] dark:bg-[#09090b]/45">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <ArrowUpRight size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-ink-faint">Spent (Rs.)</p>
              {summaryLoading ? (
                <div className="mt-1 h-4 w-16 animate-pulse rounded bg-elevated" />
              ) : (
                <p className="truncate text-base font-extrabold text-ink tabular-nums">
                  Rs. {commuterStats.spentRupees.toLocaleString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-line bg-elevated/40 px-3.5 py-3 dark:border-white/[0.06] dark:bg-[#09090b]/45">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <Leaf size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-ink-faint">Est. CO₂ Saved (kg)</p>
              {summaryLoading ? (
                <div className="mt-1 h-4 w-16 animate-pulse rounded bg-elevated" />
              ) : (
                <p className="truncate text-base font-extrabold text-ink tabular-nums">
                  {commuterStats.totalCo2Kg} kg
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Editable profile */}
      <form onSubmit={handleSave} noValidate className="mt-6 space-y-6">
        <Card icon={UserRound} title="Personal details" description="How drivers and passengers see you.">
          <div className="grid gap-4 sm:grid-cols-2">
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
              label="WhatsApp number"
              required
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="923001234567"
              value={values.whatsapp_number}
              onChange={(event) => update({ whatsapp_number: event.target.value })}
              error={errors.whatsapp_number}
              hint="International format without +. Local 03xx numbers work too."
            />
          </div>
        </Card>

        <Card
          icon={MapPin}
          title="Home campus"
          description="Your ride feed and posting form are pre-filled with these."
        >
          <CampusFields
            city={values.city}
            university={values.university}
            onCityChange={handleCityChange}
            onUniversityChange={(university) => update({ university })}
            errors={errors}
          />
        </Card>

        <Card
          icon={Car}
          title="Saved vehicle"
          description="Optional — auto-filled every time you post a ride."
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              label="Model"
              optional
              placeholder="e.g. Suzuki Cultus"
              value={values.vehicle_model}
              onChange={(event) => update({ vehicle_model: event.target.value })}
            />
            <TextField
              label="Color"
              optional
              placeholder="e.g. Silver"
              value={values.vehicle_color}
              onChange={(event) => update({ vehicle_color: event.target.value })}
            />
            <TextField
              label="Number plate"
              optional
              placeholder="e.g. LEA 1234"
              value={values.vehicle_plate}
              onChange={(event) => update({ vehicle_plate: event.target.value })}
            />
          </div>
        </Card>

        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:text-rose-400"
          >
            {formError}
          </p>
        )}
        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? (
              <>
                <Spinner size={16} />
                Saving…
              </>
            ) : (
              <>
                <Save size={16} aria-hidden="true" />
                Save changes
              </>
            )}
          </button>
        </div>
      </form>

      {/* Appearance */}
      <Card
        icon={SunMoon}
        title="Appearance"
        description="Switch between light and dark mode. Your choice is remembered on this device."
        className="card mt-6 p-6"
      >
        <div className="flex items-center justify-between rounded-xl border border-line bg-elevated px-4 py-3">
          <span className="text-sm font-semibold text-ink">Dark mode</span>
          <ThemeToggle />
        </div>
      </Card>

      {/* Security */}
      <Card icon={KeyRound} title="Security" className="card mt-6 p-6">
        <TextField
          label="Email"
          icon={Mail}
          value={user?.email ?? ''}
          disabled
          hint="Your email is managed by your sign-in method and can't be changed here."
        />
        {isGoogleUser ? (
          <p className="mt-4 text-sm text-ink-soft">
            You signed in with Google, so your password is managed in your Google account.
          </p>
        ) : (
          <form onSubmit={handleChangePassword} noValidate className="mt-5 border-t border-line pt-5">
            <h3 className="text-sm font-bold text-ink">Change password</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <PasswordField
                label="New password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={passwords.next}
                onChange={(event) => setPasswords((current) => ({ ...current, next: event.target.value }))}
              />
              <PasswordField
                label="Confirm new password"
                autoComplete="new-password"
                placeholder="Repeat your new password"
                value={passwords.confirm}
                onChange={(event) => setPasswords((current) => ({ ...current, confirm: event.target.value }))}
              />
            </div>
            {passwordError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:text-rose-400"
              >
                {passwordError}
              </p>
            )}
            <div className="mt-4">
              <button type="submit" className="btn btn-outline" disabled={changingPassword}>
                {changingPassword ? (
                  <>
                    <Spinner size={16} />
                    Updating…
                  </>
                ) : (
                  'Update password'
                )}
              </button>
            </div>
          </form>
        )}
      </Card>

      {/* Logout */}
      <div className="mt-8 flex justify-end">
        <button type="button" className="btn btn-danger" onClick={handleSignOut} disabled={signingOut}>
          <LogOut size={16} aria-hidden="true" />
          {signingOut ? 'Signing out…' : 'Logout'}
        </button>
      </div>
    </div>
  )
}
