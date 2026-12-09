import { useEffect, useState } from 'react'
import { CircleAlert, Star } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { Spinner } from '@/components/ui/States'
import { submitRating } from '@/lib/rides'
import { describeError } from '@/lib/errors'
import { cx } from '@/lib/format'

const PRAISE_TAGS = ['Punctual', 'Safe Driver', 'Clean Car', 'Friendly']

const SCORE_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Great',
  5: 'Excellent',
}

/**
 * Dark-obsidian post-ride rating modal: 1–5 amber stars, quick praise tags,
 * and an optional short comment.
 */
export default function RatingModal({ open, booking, reviewerId, onClose, onSubmitted }) {
  const [score, setScore] = useState(5)
  const [hoveredScore, setHoveredScore] = useState(0)
  const [tags, setTags] = useState([])
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (open) {
      setScore(5)
      setHoveredScore(0)
      setTags([])
      setComment('')
      setError(null)
    }
  }, [open, booking?.id])

  const ride = booking?.ride
  const driverName = ride?.driver?.full_name || 'your driver'
  const activeStars = hoveredScore || score

  const toggleTag = (tag) => {
    setTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!ride || !reviewerId || score < 1 || score > 5) return
    setBusy(true)
    setError(null)
    const { error: submitError } = await submitRating({
      rideId: ride.id,
      reviewerId,
      driverId: ride.driver_id,
      score,
      tags,
      comment,
    })
    setBusy(false)
    if (submitError) {
      setError(describeError(submitError, 'Could not submit your rating. Please try again.'))
      return
    }
    onSubmitted?.(ride.id, score)
  }

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      dismissable={!busy}
      size="sm"
      title={`Rate ${driverName}`}
      description={ride ? `${ride.pickup_area} → ${ride.university}` : undefined}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" form="rate-driver-form" className="btn btn-primary" disabled={busy || score < 1}>
            {busy && <Spinner size={15} />}
            {busy ? 'Submitting…' : 'Submit Rating'}
          </button>
        </>
      }
    >
      <form id="rate-driver-form" onSubmit={handleSubmit} className="space-y-5">
        {/* Interactive 1–5 amber star selector */}
        <div>
          <p className="label">How was your ride?</p>
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Rating from 1 to 5 stars">
            {[1, 2, 3, 4, 5].map((value) => {
              const filled = value <= activeStars
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={score === value}
                  aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                  onClick={() => setScore(value)}
                  onMouseEnter={() => setHoveredScore(value)}
                  onMouseLeave={() => setHoveredScore(0)}
                  className="rounded-lg p-1.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Star
                    size={28}
                    className={cx(
                      'transition-colors',
                      filled
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-ink-faint/40 hover:text-amber-400/70',
                    )}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
            <span className="ml-2 text-xs font-bold text-amber-500 dark:text-amber-400">
              {SCORE_LABELS[activeStars]}
            </span>
          </div>
        </div>

        {/* Toggleable quick praise tags */}
        <div>
          <p className="label">
            What went well? <span className="text-xs font-medium text-ink-faint">(optional)</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {PRAISE_TAGS.map((tag) => {
              const selected = tags.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleTag(tag)}
                  className={cx(
                    'rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition-colors',
                    selected
                      ? 'bg-accent-tint text-teal-text ring-accent/40'
                      : 'bg-elevated text-ink-soft ring-line hover:text-ink',
                  )}
                >
                  {tag}
                </button>
              )
            })}
          </div>
        </div>

        {/* Optional short comment */}
        <div>
          <label htmlFor="rating-comment" className="label">
            Comment <span className="text-xs font-medium text-ink-faint">(optional)</span>
          </label>
          <textarea
            id="rating-comment"
            rows={3}
            maxLength={240}
            placeholder="Share a quick note about your trip…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="input resize-none"
          />
        </div>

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
