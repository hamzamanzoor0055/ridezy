import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import Modal from '@/components/ui/Modal'
import { TextField } from '@/components/ui/Field'
import CampusFields from '@/components/ui/CampusFields'
import { Spinner } from '@/components/ui/States'
import { saveMyProfile } from '@/lib/rides'
import { describeError } from '@/lib/errors'
import { isValidWhatsApp, normalizeWhatsApp } from '@/lib/whatsapp'
import { getUniversities } from '@/data/locations'

const INITIAL = { full_name: '', whatsapp_number: '', city: '', university: '' }

function validate(values) {
  const errors = {}
  if (!values.full_name.trim()) errors.full_name = 'Please tell us your name.'
  if (!isValidWhatsApp(normalizeWhatsApp(values.whatsapp_number)))
    errors.whatsapp_number = 'Enter a valid WhatsApp number, e.g. 923001234567.'
  if (!values.city) errors.city = 'Select your city.'
  if (!values.university) errors.university = 'Select your university.'
  return errors
}

/**
 * Blocking one-step profile completion. Google only hands over a name and an
 * avatar, so whenever the signed-in profile is missing a WhatsApp number,
 * city or university (needsOnboarding in AuthContext), this modal takes over
 * the screen and cannot be dismissed until the fields are saved.
 */
export default function OnboardingModal() {
  const { user, profile, needsOnboarding, refreshProfile } = useAuth()
  const toast = useToast()
  const [values, setValues] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [prefilled, setPrefilled] = useState(false)

  // Fill the form once from whatever the profile and the OAuth identity know.
  useEffect(() => {
    if (!needsOnboarding || prefilled) return
    setValues({
      full_name: profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || '',
      whatsapp_number: profile?.whatsapp_number ?? '',
      city: profile?.city ?? '',
      university: profile?.university ?? '',
    })
    setPrefilled(true)
  }, [needsOnboarding, prefilled, profile, user])

  // Reset the form state when the modal is done, so a re-trigger starts clean.
  useEffect(() => {
    if (needsOnboarding) return
    setPrefilled(false)
    setErrors({})
    setFormError(null)
    setSaving(false)
  }, [needsOnboarding])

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
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    setFormError(null)
    const { error } = await saveMyProfile(
      user.id,
      {
        ...values,
        full_name: values.full_name.trim(),
        whatsapp_number: normalizeWhatsApp(values.whatsapp_number),
        // Vehicle details are not part of onboarding; keep whatever exists.
        vehicle_model: profile?.vehicle_model ?? '',
        vehicle_color: profile?.vehicle_color ?? '',
        vehicle_plate: profile?.vehicle_plate ?? '',
      },
      Boolean(profile?.id),
    )
    setSaving(false)

    if (error) {
      setFormError(describeError(error, 'Could not save your profile. Please try again.'))
      return
    }
    await refreshProfile()
    toast.show('Profile saved — welcome aboard!', 'success')
  }

  return (
    <Modal
      open={needsOnboarding}
      onClose={() => {}}
      dismissable={false}
      title="Almost there — complete your profile"
      description="Add your WhatsApp number, city and university so drivers and passengers on your commute can find you. You can change these later in your profile."
      footer={
        <button type="submit" form="onboarding-form" className="btn btn-primary" disabled={saving}>
          {saving ? (
            <>
              <Spinner size={16} />
              Saving…
            </>
          ) : (
            'Save and continue'
          )}
        </button>
      }
    >
      <form id="onboarding-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField
          label="Full name"
          required
          placeholder="e.g. Muhammad Ahmed"
          autoComplete="name"
          value={values.full_name}
          onChange={(event) => update({ full_name: event.target.value })}
          error={errors.full_name}
        />
        <TextField
          label="WhatsApp number"
          required
          type="tel"
          inputMode="numeric"
          placeholder="923001234567"
          autoComplete="tel"
          value={values.whatsapp_number}
          onChange={(event) => update({ whatsapp_number: event.target.value })}
          error={errors.whatsapp_number}
          hint="International format without +, e.g. 923001234567. Local 03xx numbers work too."
        />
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
      </form>
    </Modal>
  )
}
