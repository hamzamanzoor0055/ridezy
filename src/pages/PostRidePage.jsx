import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Car,
  CircleAlert,
  Clock,
  GraduationCap,
  Home,
  MapPin,
  NotebookPen,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useDrivingRoute, usePageTitle } from '@/hooks'
import { estimateFarePerSeat, formatDistanceKm } from '@/utils/routing'
import { postRide } from '@/lib/rides'
import { describeError } from '@/lib/errors'
import { parseDateTimeLocal, toDateTimeLocalValue } from '@/lib/format'
import { DEFAULT_CITY, getCity, getCityCenter, getUniversities, getUniversityCoords } from '@/data/locations'
import PickupPicker from '@/components/map/PickupPicker'
import CampusFields from '@/components/ui/CampusFields'
import Switch from '@/components/ui/Switch'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { Stepper, TextField, TextareaField } from '@/components/ui/Field'
import { Spinner } from '@/components/ui/States'

const DIRECTION_OPTIONS = [
  { value: 'to_uni', label: 'To University', icon: GraduationCap },
  { value: 'from_uni', label: 'From University', icon: Home },
]

const MAX_SEATS = 8

/** Local datetime-local value for tomorrow at 08:00 — the typical campus run. */
function defaultDeparture() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(8, 0, 0, 0)
  return toDateTimeLocalValue(date)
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

function validate(values, pin) {
  const errors = {}
  if (!values.city) errors.city = 'Select your city.'
  if (!values.university) errors.university = 'Select your university.'
  if (!values.pickup_area.trim()) errors.pickup_area = 'Name your starting area or landmark.'
  if (!pin) errors.pin = 'Drop the pin where you are leaving from.'
  const departure = parseDateTimeLocal(values.departure)
  if (!departure) {
    errors.departure = 'Pick a departure date and time.'
  } else if (departure.getTime() < Date.now() - 60_000) {
    errors.departure = 'The departure must be in the future.'
  }
  if (!Number.isInteger(values.seats) || values.seats < 1 || values.seats > MAX_SEATS) {
    errors.seats = `Seats must be between 1 and ${MAX_SEATS}.`
  }
  const fare = values.fare === '' ? 0 : Number(values.fare)
  if (!Number.isFinite(fare) || fare < 0 || fare > 9999.99) {
    errors.fare = 'Enter a fare between 0 and 9999.99, or leave it empty for a free ride.'
  }
  if (!values.vehicle_model.trim()) errors.vehicle_model = 'Tell passengers what you drive.'
  if (!values.vehicle_color.trim()) errors.vehicle_color = 'Add the colour so passengers spot your car.'
  if (!values.vehicle_plate.trim()) errors.vehicle_plate = 'Add the number plate.'
  return errors
}

export default function PostRidePage() {
  const { user, profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  usePageTitle('Post a Ride')

  // Optional pre-fill when coming from "Offer a Ride" on a passenger's ride request.
  const prefill = location.state ?? {}
  const initialCity = getCity(prefill.city)
    ? prefill.city
    : getCity(profile?.city)
      ? profile.city
      : DEFAULT_CITY.name
  const [values, setValues] = useState(() => ({
    city: initialCity,
    university: getUniversities(initialCity).includes(prefill.university)
      ? prefill.university
      : getUniversities(initialCity).includes(profile?.university)
        ? profile.university
        : '',
    direction: prefill.direction === 'from_uni' ? 'from_uni' : 'to_uni',
    female_only: false,
    pickup_area: typeof prefill.pickup_area === 'string' ? prefill.pickup_area : '',
    departure: defaultDeparture(),
    seats: 3,
    fare: '',
    // Saved vehicle details from the profile fill these in (Profile page).
    vehicle_model: profile?.vehicle_model ?? '',
    vehicle_color: profile?.vehicle_color ?? '',
    vehicle_plate: profile?.vehicle_plate ?? '',
    notes: '',
  }))
  const [pin, setPin] = useState(null)
  const cityCenter = useMemo(() => getCityCenter(values.city), [values.city])
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [posting, setPosting] = useState(false)

  // Road route between the dropped pin and the selected university powers the
  // suggested fare below (respecting to_uni vs from_uni).
  const campusCoords = values.university ? getUniversityCoords(values.city, values.university) : null
  const pinCoords = pin ? [pin.lat, pin.lng] : null
  const routeStart = values.direction === 'from_uni' ? campusCoords : pinCoords
  const routeEnd = values.direction === 'from_uni' ? pinCoords : campusCoords
  const route = useDrivingRoute(routeStart, routeEnd)
  const suggestion = useMemo(() => {
    if (!route) return null
    const fare = estimateFarePerSeat(route.distanceKm, values.seats)
    const km = formatDistanceKm(route.distanceKm)
    return fare && km ? { fare, km } : null
  }, [route, values.seats])

  const update = (patch) => {
    setValues((current) => ({ ...current, ...patch }))
    setErrors((current) => {
      if (!Object.keys(patch).some((key) => current[key])) return current
      const next = { ...current }
      for (const key of Object.keys(patch)) delete next[key]
      return next
    })
  }

  const handlePin = (next) => {
    setPin(next)
    setErrors((current) => (current.pin ? { ...current, pin: undefined } : current))
  }

  // A new city moves the pickup point with it — clear the stale pin and any
  // university the new city does not offer.
  const handleCityChange = (city) => {
    const keepUniversity = getUniversities(city).includes(values.university)
    update(keepUniversity ? { city } : { city, university: '' })
    setPin(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validate(values, pin)
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) {
      setFormError('Please fix the highlighted fields before publishing.')
      return
    }

    setPosting(true)
    const departure = parseDateTimeLocal(values.departure)
    const { error } = await postRide({
      driver_id: user.id,
      city: values.city,
      university: values.university,
      direction: values.direction,
      gender_preference: values.female_only ? 'female_only' : 'any',
      pickup_area: values.pickup_area.trim(),
      pickup_lat: pin.lat,
      pickup_lng: pin.lng,
      departure_time: departure.toISOString(),
      total_seats: values.seats,
      available_seats: values.seats,
      fare_per_seat: values.fare === '' ? 0 : Number(values.fare),
      vehicle_model: values.vehicle_model.trim(),
      vehicle_color: values.vehicle_color.trim(),
      vehicle_plate: values.vehicle_plate.trim(),
      notes: values.notes.trim() || null,
    })
    setPosting(false)

    if (error) {
      setFormError(describeError(error, 'Could not publish your ride. Please try again.'))
      return
    }
    toast.show('Your ride is live! Manage requests from My Rides.', 'success')
    navigate('/my-rides')
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Post a Ride</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Share your commute — students at your university will find it in their ride feed.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
        <Card icon={Clock} title="Route" description="Where you're headed and from which campus direction.">
          <CampusFields
            city={values.city}
            university={values.university}
            onCityChange={handleCityChange}
            onUniversityChange={(university) => update({ university })}
            errors={errors}
          />
          <div className="mt-4">
            <span className="label">Direction</span>
            <SegmentedControl
              label="Direction"
              options={DIRECTION_OPTIONS}
              value={values.direction}
              onChange={(direction) => update({ direction })}
              stretch
              compact
            />
          </div>
          <div className="mt-5 border-t border-line pt-5">
            <Switch
              checked={values.female_only}
              onChange={(female_only) => update({ female_only })}
              label="Female-Only Ride"
              description="Only female passengers can request this ride"
            />
          </div>
        </Card>

        <Card
          icon={MapPin}
          title={values.direction === 'from_uni' ? 'Drop-off Point' : 'Starting Point'}
          description={
            values.direction === 'from_uni'
              ? 'Drop the pin where you are heading after leaving campus.'
              : 'Drop the pin where you are leaving from.'
          }
        >
          <PickupPicker
            label={values.direction === 'from_uni' ? 'Drop-off area / landmark' : 'Starting area / landmark'}
            required
            placeholder="e.g. G-11 Markaz or Sector F-10"
            hint="Search for a place, or use My Location."
            error={errors.pickup_area}
            text={values.pickup_area}
            onTextChange={(pickup_area) => update({ pickup_area })}
            pin={pin}
            onPinChange={handlePin}
            center={cityCenter}
            pinLabel={values.direction === 'from_uni' ? 'Your drop-off point' : 'Your starting point'}
            mapClassName="h-[320px] sm:h-[400px]"
            mapHint="Search, tap My Location, or click the map to drop the pin, then drag it to fine-tune."
          />
        </Card>

        <Card icon={Wallet} title="Schedule, seats & fare">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Departure date & time"
              required
              type="datetime-local"
              min={toDateTimeLocalValue(new Date())}
              value={values.departure}
              onChange={(event) => update({ departure: event.target.value })}
              error={errors.departure}
            />
            <div>
              <span className="label">
                Available seats<span className="ml-0.5 text-rose-500" aria-hidden="true">*</span>
              </span>
              <Stepper
                ariaLabel="Available seats"
                value={values.seats}
                min={1}
                max={MAX_SEATS}
                onChange={(seats) => update({ seats })}
              />
              {errors.seats ? (
                <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errors.seats}
                </p>
              ) : (
                <p className="hint">Seats you're offering, including your own passengers' space.</p>
              )}
            </div>
          </div>
          <div className="mt-4">
            <TextField
              label="Fare per seat (Rs.)"
              type="number"
              inputMode="decimal"
              min="0"
              max="9999.99"
              step="10"
              placeholder="e.g. 150"
              value={values.fare}
              onChange={(event) => update({ fare: event.target.value })}
              error={errors.fare}
              hint="Split your fuel cost. Enter 0 or leave empty to offer the ride for free."
            />
            {suggestion && (
              <button
                type="button"
                onClick={() => update({ fare: String(suggestion.fare) })}
                title="Click to use the suggested fare"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-accent-tint px-2.5 py-1.5 text-xs font-bold text-teal-text transition-colors hover:bg-accent/20"
              >
                <Sparkles size={13} aria-hidden="true" />
                Suggested: Rs. {suggestion.fare}/seat ({suggestion.km} km)
              </button>
            )}
          </div>
        </Card>

        <Card icon={Car} title="Your vehicle" description="Pre-filled from your saved vehicle (Profile page).">
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              label="Model"
              required
              placeholder="e.g. Suzuki Cultus"
              value={values.vehicle_model}
              onChange={(event) => update({ vehicle_model: event.target.value })}
              error={errors.vehicle_model}
            />
            <TextField
              label="Color"
              required
              placeholder="e.g. Silver"
              value={values.vehicle_color}
              onChange={(event) => update({ vehicle_color: event.target.value })}
              error={errors.vehicle_color}
            />
            <TextField
              label="Number plate"
              required
              placeholder="e.g. LEA 1234"
              value={values.vehicle_plate}
              onChange={(event) => update({ vehicle_plate: event.target.value })}
              error={errors.vehicle_plate}
            />
          </div>
        </Card>

        <Card icon={NotebookPen} title="Trip notes" description="Optional — anything passengers should know.">
          <TextareaField
            label="Notes"
            optional
            rows={3}
            placeholder="e.g. I leave sharp at 8. AC on. Ladies preferred for the front seat."
            value={values.notes}
            onChange={(event) => update({ notes: event.target.value })}
          />
        </Card>

        {formError && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:text-rose-400"
          >
            <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {formError}
          </p>
        )}

        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary btn-lg" disabled={posting}>
            {posting ? (
              <>
                <Spinner size={17} />
                Publishing…
              </>
            ) : (
              <>
                <MapPin size={17} aria-hidden="true" />
                Publish ride
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
