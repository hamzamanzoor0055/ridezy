import { useEffect, useState } from 'react'
import { CircleAlert, GraduationCap, Home } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { Stepper, TextField, TextareaField } from '@/components/ui/Field'
import { Spinner } from '@/components/ui/States'
import { createRideRequest } from '@/lib/rides'
import { describeError } from '@/lib/errors'
import { parseDateTimeLocal, toDateTimeLocalValue } from '@/lib/format'

const DIRECTION_OPTIONS = [
  { value: 'to_uni', label: 'To University', icon: GraduationCap },
  { value: 'from_uni', label: 'From University', icon: Home },
]

function defaultDeparture() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(8, 0, 0, 0)
  return toDateTimeLocalValue(date)
}

/**
 * Dark-obsidian modal for students to post an open ride request
 * ("looking for a ride" board on the Ride Feed).
 */
export default function RequestRideModal({ open, userId, city, university, onClose, onCreated }) {
  const [direction, setDirection] = useState('to_uni')
  const [pickupArea, setPickupArea] = useState('')
  const [destination, setDestination] = useState(university || '')
  const [departure, setDeparture] = useState(defaultDeparture)
  const [seatsNeeded, setSeatsNeeded] = useState(1)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!open) return
    setDirection('to_uni')
    setPickupArea('')
    setDestination(university || '')
    setDeparture(defaultDeparture())
    setSeatsNeeded(1)
    setNotes('')
    setError(null)
  }, [open, university])

  const handleDirectionChange = (next) => {
    setDirection(next)
    if (next === 'to_uni') {
      if (pickupArea === university) setPickupArea('')
      if (!destination.trim() && university) setDestination(university)
    } else if (next === 'from_uni') {
      if (!pickupArea.trim() && university) setPickupArea(university)
      if (destination === university) setDestination('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!pickupArea.trim()) {
      setError('Enter your pickup area (e.g. H-13).')
      return
    }
    if (!destination.trim()) {
      setError('Enter your destination.')
      return
    }
    const dep = parseDateTimeLocal(departure)
    if (!dep || dep.getTime() < Date.now() - 60_000) {
      setError('Choose a future departure date and time.')
      return
    }

    setBusy(true)
    setError(null)
    const { error: createError } = await createRideRequest({
      passenger_id: userId,
      city,
      university: university || destination.trim(),
      direction,
      pickup_area: pickupArea.trim(),
      destination: destination.trim(),
      departure_time: dep.toISOString(),
      seats_needed: seatsNeeded,
      notes: notes.trim() || null,
    })
    setBusy(false)

    if (createError) {
      setError(describeError(createError, 'Could not post your ride request. Please try again.'))
      return
    }
    onCreated?.()
  }

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      dismissable={!busy}
      size="md"
      title="Request a Ride"
      description="Let drivers heading your way know when and where you need a seat."
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" form="request-ride-form" className="btn btn-primary" disabled={busy}>
            {busy && <Spinner size={15} />}
            {busy ? 'Posting…' : 'Post Request'}
          </button>
        </>
      }
    >
      <form id="request-ride-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className="label">Direction</span>
          <SegmentedControl
            label="Direction"
            options={DIRECTION_OPTIONS}
            value={direction}
            onChange={handleDirectionChange}
            stretch
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Pickup Area"
            required
            placeholder={direction === 'from_uni' ? university || 'Your campus' : 'e.g. G-11 Markaz'}
            value={pickupArea}
            onChange={(e) => setPickupArea(e.target.value)}
          />
          <TextField
            label="Destination"
            required
            placeholder={direction === 'to_uni' ? university || 'Your campus' : 'e.g. G-11 Markaz'}
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Departure Date & Time"
            required
            type="datetime-local"
            min={toDateTimeLocalValue(new Date())}
            value={departure}
            onChange={(e) => setDeparture(e.target.value)}
          />
          <div>
            <span className="label">
              Seats Needed<span className="ml-0.5 text-rose-500" aria-hidden="true">*</span>
            </span>
            <Stepper
              ariaLabel="Seats needed"
              value={seatsNeeded}
              min={1}
              max={4}
              onChange={setSeatsNeeded}
            />
          </div>
        </div>

        <TextareaField
          label="Notes"
          optional
          rows={2}
          maxLength={240}
          placeholder="e.g. Flexible by 15 mins, can chip in for fuel."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-400"
          >
            <CircleAlert size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
