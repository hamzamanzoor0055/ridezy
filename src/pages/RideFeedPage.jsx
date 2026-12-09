import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpDown,
  Car,
  Clock,
  GraduationCap,
  Hand,
  Home,
  List,
  Map as MapIcon,
  MessageSquareText,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  University,
  Users,
  Venus,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { cancelRideRequest, fetchDriverRatings, fetchRideFeed, fetchRideRequests } from '@/lib/rides'
import { describeError } from '@/lib/errors'
import { cx, dayRange, DIRECTION_LABELS, formatTime, relativeDay, seatsLabel, toDateInputValue } from '@/lib/format'
import { haversineKm } from '@/utils/routing'
import { useDebouncedValue, useLoad, usePageTitle } from '@/hooks'
import { DEFAULT_CITY, CITY_NAMES, getCity, getUniversities } from '@/data/locations'
import RideMap, { getUserLocation } from '@/components/map/Map'
import RideCard from '@/components/rides/RideCard'
import RequestRideModal from '@/components/rides/RequestRideModal'
import NextUpBanner from '@/components/rides/NextUpBanner'
import Avatar from '@/components/ui/Avatar'
import SegmentedControl from '@/components/ui/SegmentedControl'
import UniversitySelect from '@/components/ui/UniversitySelect'
import VerifiedStudentBadge from '@/components/ui/VerifiedStudentBadge'
import { EmptyState, ErrorState, SkeletonCard, Spinner } from '@/components/ui/States'

const DIRECTION_OPTIONS = [
  { value: 'all', label: 'All', icon: Search },
  { value: 'to_uni', label: 'To University', icon: GraduationCap },
  { value: 'from_uni', label: 'From University', icon: Home },
]

const SORT_LABELS = {
  soonest: 'soonest first',
  cheapest: 'cheapest first',
  nearest: 'nearest first',
}

function FilterLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-xs font-semibold text-ink-faint">
      {children}
    </label>
  )
}

function RideRequestCard({ request, currentUserId, onOffer, onCancel, cancelBusy }) {
  const passenger = request.passenger
  const isMine = request.passenger_id === currentUserId
  const DirectionIcon = request.direction === 'from_uni' ? Home : GraduationCap

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-card transition-colors hover:border-teal/50 dark:border-white/[0.08] dark:bg-[#121215]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar src={passenger?.avatar_url} name={passenger?.full_name} size={38} className="ring-line" />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
                <span className="truncate">{passenger?.full_name || 'Student'}</span>
                <VerifiedStudentBadge verified={Boolean(passenger?.is_edu_verified)} size={14} />
              </p>
              <p className="truncate text-xs text-ink-faint">{passenger?.university || request.university}</p>
            </div>
          </div>
          <span className="chip shrink-0">
            <Users size={12} className="text-teal-text" aria-hidden="true" />
            {seatsLabel(request.seats_needed)}
          </span>
        </div>

        <div className="mt-3 rounded-xl bg-elevated/60 p-3">
          <p className="text-sm font-bold text-ink">
            {request.pickup_area} <span className="text-teal-text">→</span> {request.destination}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <Clock size={13} className="text-teal-text" aria-hidden="true" />
              {relativeDay(request.departure_time)}, {formatTime(request.departure_time)}
            </span>
            <span className="inline-flex items-center gap-1">
              <DirectionIcon size={13} className="text-teal-text" aria-hidden="true" />
              {DIRECTION_LABELS[request.direction]}
            </span>
          </div>
          {request.notes && (
            <p className="mt-2 flex items-start gap-1.5 border-t border-line pt-2 text-xs leading-relaxed text-ink-soft">
              <MessageSquareText size={13} className="mt-0.5 shrink-0 text-ink-faint" aria-hidden="true" />
              <span>{request.notes}</span>
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-2">
        {isMine ? (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={cancelBusy}
            onClick={onCancel}
          >
            {cancelBusy ? <Spinner size={13} /> : <X size={14} aria-hidden="true" />}
            Cancel Request
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-sm group" onClick={onOffer}>
            Offer a Ride
            <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  )
}

const SHORT_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

function buildEmptyTitle({ city, homeCity, university, date, areaInput, femaleOnly, direction }) {
  const parts = [`No ${femaleOnly ? 'female-only ' : ''}rides found`]
  if (university) {
    parts.push(`for ${university}`)
  } else if (city !== homeCity) {
    parts.push(`in ${city}`)
  }
  const area = areaInput.trim()
  if (area) parts.push(`near "${area}"`)
  if (date) {
    const parsed = dayRange(date).start
    if (!Number.isNaN(parsed.getTime())) {
      parts.push(`on ${SHORT_DATE.format(parsed)}`)
    }
  }
  if (direction === 'from_uni') parts.push('(From University)')
  return parts.join(' ')
}

export default function RideFeedPage() {
  const { user, profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  usePageTitle('Ride Feed')

  // RequireAuth only lets the page render once the profile has loaded, so the
  // campus filters can be seeded straight from it.
  const homeCity = getCity(profile?.city) ? profile.city : DEFAULT_CITY.name
  const homeUniversity = getUniversities(homeCity).includes(profile?.university) ? profile.university : ''

  const [city, setCity] = useState(homeCity)
  const [university, setUniversity] = useState(homeUniversity)
  const [direction, setDirection] = useState('to_uni')
  const [date, setDate] = useState('')
  const [areaInput, setAreaInput] = useState('')
  const [femaleOnly, setFemaleOnly] = useState(false)
  const pickupArea = useDebouncedValue(areaInput, 350)

  // 'list' | 'map' — mobile only; the desktop split view shows both.
  const [mobileView, setMobileView] = useState('list')
  // { id, seq } — which ride pin the map should fly to (seq re-triggers it).
  const [focus, setFocus] = useState(null)
  // Desktop: is the side map visible? Hovering a card emphasises its pin.
  const [showMap, setShowMap] = useState(true)
  const [showFilters, setShowFilters] = useState(false)
  const [hoveredRideId, setHoveredRideId] = useState(null)
  const [sortBy, setSortBy] = useState('soonest')
  const [userPos, setUserPos] = useState(null)
  const [feedTab, setFeedTab] = useState('rides')
  const [requestModalOpen, setRequestModalOpen] = useState(false)
  const [cancellingReqId, setCancellingReqId] = useState(null)

  useEffect(() => {
    let active = true
    getUserLocation().then((pos) => {
      if (active && pos) setUserPos(pos)
    })
    return () => {
      active = false
    }
  }, [])

  const { data, loading, error, reload } = useLoad(async () => {
    const [{ rides, count, error: feedError }, { requests: rideRequests }] = await Promise.all([
      fetchRideFeed({ city, university, direction, date, pickupArea, femaleOnly }),
      fetchRideRequests({ direction }),
    ])
    if (feedError) throw feedError
    const { ratingsByDriver } = await fetchDriverRatings(rides.map((r) => r.driver_id))
    return { rides, count, ratingsByDriver, rideRequests }
  }, [city, university, direction, date, pickupArea, femaleOnly])

  const rides = data?.rides ?? []
  const count = data?.count ?? 0
  const ratingsByDriver = data?.ratingsByDriver ?? {}
  const rideRequests = data?.rideRequests ?? []

  const filteredRequests = useMemo(() => {
    const q = areaInput.trim().toLowerCase()
    if (!q) return rideRequests
    return rideRequests.filter(
      (req) =>
        req.pickup_area?.toLowerCase().includes(q) ||
        req.destination?.toLowerCase().includes(q) ||
        req.passenger?.full_name?.toLowerCase().includes(q),
    )
  }, [rideRequests, areaInput])

  const handleCancelRequest = async (requestId) => {
    setCancellingReqId(requestId)
    const { error: cancelError } = await cancelRideRequest(requestId)
    setCancellingReqId(null)
    if (cancelError) {
      toast.show(describeError(cancelError, 'Could not cancel this request.'), 'error')
      return
    }
    toast.show('Ride request cancelled.', 'success')
    reload()
  }

  // Compute distance from the user (when geolocation is granted) and apply smart sorting.
  const distanceByRide = useMemo(() => {
    const map = new Map()
    if (!userPos) return map
    for (const ride of rides) {
      const lat = ride.start_lat ?? ride.pickup_lat
      const lng = ride.start_lng ?? ride.pickup_lng
      const km = haversineKm(userPos, { lat, lng })
      if (km !== null) map.set(ride.id, km)
    }
    return map
  }, [rides, userPos])

  const sortedRides = useMemo(() => {
    if (sortBy === 'soonest') return rides
    const copy = [...rides]
    if (sortBy === 'cheapest') {
      copy.sort((a, b) => {
        const fareDiff = (Number(a.fare_per_seat) || 0) - (Number(b.fare_per_seat) || 0)
        if (fareDiff !== 0) return fareDiff
        return new Date(a.departure_time) - new Date(b.departure_time)
      })
      return copy
    }
    if (sortBy === 'nearest' && userPos) {
      copy.sort((a, b) => {
        const da = distanceByRide.get(a.id) ?? Infinity
        const db = distanceByRide.get(b.id) ?? Infinity
        if (da !== db) return da - db
        return new Date(a.departure_time) - new Date(b.departure_time)
      })
    }
    return copy
  }, [rides, sortBy, userPos, distanceByRide])

  const handleSortChange = (next) => {
    setSortBy(next)
    if (next === 'nearest' && !userPos) {
      getUserLocation().then((pos) => {
        if (pos) setUserPos(pos)
      })
    }
  }

  const filtersDirty =
    city !== homeCity ||
    university !== homeUniversity ||
    direction !== 'to_uni' ||
    date !== '' ||
    areaInput !== '' ||
    femaleOnly

  const resetFilters = () => {
    setCity(homeCity)
    setUniversity(homeUniversity)
    setDirection('to_uni')
    setDate('')
    setAreaInput('')
    setFemaleOnly(false)
  }

  const handleCityChange = (next) => {
    setCity(next)
    setUniversity((current) => (getUniversities(next).includes(current) ? current : ''))
  }

  const locate = (rideId) => {
    setFocus((current) => ({ id: rideId, seq: (current?.seq ?? 0) + 1 }))
    setMobileView('map')
    setShowMap(true)
  }

  return (
    <div className="mx-auto flex w-full max-w-[96rem] flex-col px-4 py-4 sm:px-6 lg:h-[calc(100vh-4rem)] lg:overflow-hidden lg:px-8 lg:py-5">
      {/* Soonest upcoming ride (driver or accepted passenger); renders nothing if none */}
      <NextUpBanner className="mb-3" />

      {/* Top tab switcher: Available Rides | Ride Requests */}
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Ride feed mode"
          options={[
            { value: 'rides', label: 'Available Rides', icon: Car, count },
            { value: 'requests', label: 'Ride Requests', icon: Hand, count: filteredRequests.length },
          ]}
          value={feedTab}
          onChange={setFeedTab}
        />
        {feedTab === 'requests' && (
          <button
            type="button"
            onClick={() => setRequestModalOpen(true)}
            className="btn btn-primary btn-sm"
          >
            <Plus size={15} aria-hidden="true" />
            Request a Ride
          </button>
        )}
      </div>

      {/* Compact toolbar: title, direction, area search, filter & map toggles */}
      <section aria-label="Ride filters" className="card shrink-0 p-3 sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <h1 className="shrink-0 text-lg font-extrabold tracking-tight text-ink sm:text-xl">
            {feedTab === 'rides' ? 'Ride Feed' : 'Ride Requests'}
          </h1>
          <div className="w-full min-w-0 shrink-0 sm:w-auto">
            <SegmentedControl
              label="Direction"
              options={DIRECTION_OPTIONS}
              value={direction}
              onChange={setDirection}
              stretch
              compact
            />
          </div>
          <div className="relative min-w-[12rem] flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-faint"
              aria-hidden="true"
            />
            <input
              id="filter-area"
              type="search"
              aria-label="Search pickup area"
              placeholder={feedTab === 'rides' ? 'Search pickup area, e.g. Bahria Town' : 'Search area or destination, e.g. H-13'}
              className="input pr-3 pl-8.5"
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value)}
            />
          </div>
          {feedTab === 'rides' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <ArrowUpDown
                size={13}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-faint"
                aria-hidden="true"
              />
              <select
                aria-label="Sort rides by"
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="input py-1.5 pl-7.5 pr-8 text-xs font-semibold"
              >
                <option value="soonest">Sort: Soonest</option>
                <option value="cheapest">Sort: Cheapest</option>
                <option value="nearest">Sort: Nearest</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((current) => !current)}
              aria-expanded={showFilters}
              className={cx('btn btn-outline btn-sm', showFilters && 'border-accent text-teal-text')}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              Filters
            </button>
            {/* Desktop: hide / show the side map. Mobile: switch list <-> map. */}
            <button
              type="button"
              onClick={() => setShowMap((current) => !current)}
              className="btn btn-secondary btn-sm hidden lg:inline-flex"
            >
              <MapIcon size={14} aria-hidden="true" />
              {showMap ? 'Hide Map' : 'Show Map'}
            </button>
            <button
              type="button"
              onClick={() => setMobileView((current) => (current === 'map' ? 'list' : 'map'))}
              className="btn btn-secondary btn-sm lg:hidden"
            >
              {mobileView === 'map' ? <List size={14} aria-hidden="true" /> : <MapIcon size={14} aria-hidden="true" />}
              {mobileView === 'map' ? 'Show List' : 'Show Map'}
            </button>
          </div>
          )}
        </div>

        {feedTab === 'rides' && showFilters && (
          <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3 lg:flex-row lg:items-end">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <FilterLabel htmlFor="filter-city">City</FilterLabel>
                <select id="filter-city" className="input" value={city} onChange={(e) => handleCityChange(e.target.value)}>
                  {CITY_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FilterLabel htmlFor="filter-university">University / Campus</FilterLabel>
                <UniversitySelect
                  id="filter-university"
                  options={getUniversities(city)}
                  value={university}
                  onChange={setUniversity}
                  allowAll
                  allLabel="All universities"
                />
              </div>
              <div>
                <FilterLabel htmlFor="filter-date">Date</FilterLabel>
                <input
                  id="filter-date"
                  type="date"
                  className="input"
                  min={toDateInputValue(new Date())}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setFemaleOnly((current) => !current)}
                aria-pressed={femaleOnly}
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap ring-1 ring-inset transition-colors',
                  femaleOnly
                    ? 'bg-accent-tint text-teal-text ring-teal/40'
                    : 'bg-surface text-ink-soft ring-line hover:text-ink hover:ring-ink/30',
                )}
              >
                <Venus size={13} strokeWidth={2.4} aria-hidden="true" />
                Female Only
              </button>
              {filtersDirty && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {feedTab === 'requests' ? (
        <div className="mt-4 flex-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : filteredRequests.length === 0 ? (
            <EmptyState
              icon={Hand}
              title="No open ride requests yet"
              description="Need a lift to campus? Post a ride request so drivers along your route can offer you a seat."
              action={
                <button type="button" onClick={() => setRequestModalOpen(true)} className="btn btn-primary">
                  <Plus size={16} aria-hidden="true" />
                  Request a Ride
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 pb-2 md:grid-cols-2 lg:grid-cols-3">
              {filteredRequests.map((req) => (
                <RideRequestCard
                  key={req.id}
                  request={req}
                  currentUserId={user?.id}
                  cancelBusy={cancellingReqId === req.id}
                  onCancel={() => handleCancelRequest(req.id)}
                  onOffer={() =>
                    navigate('/post-ride', {
                      state: {
                        city: req.city,
                        university: req.university,
                        direction: req.direction,
                        pickup_area: req.pickup_area,
                      },
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      ) : (
      <>
      {/* Subtitle + result count cleanly beneath the toolbar */}
      <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-0.5">
        <p className="text-xs font-medium text-ink-soft">
          {direction === 'all' ? 'All rides' : DIRECTION_LABELS[direction]} · {city}
          {university ? ` · ${university}` : ''}
        </p>
        <p className="flex items-center gap-2 text-xs font-semibold text-ink-soft" aria-live="polite">
          {loading ? (
            <>
              <Spinner size={14} className="text-teal-text" />
              Searching rides…
            </>
          ) : error ? (
            'Could not load rides.'
          ) : (
            <>
              {count} {count === 1 ? 'ride' : 'rides'} found
              <span className="font-normal text-ink-faint">· {SORT_LABELS[sortBy]}</span>
            </>
          )}
        </p>
      </div>

      {/* Split screen: independently scrollable ride list on the left, viewport-fit map on the right */}
      <div className="mt-3 grid flex-1 gap-6 lg:min-h-0 lg:grid-cols-12">
        <div
          className={cx(
            'min-w-0 lg:min-h-0 lg:overflow-y-auto lg:pr-1',
            mobileView === 'list' ? 'block' : 'hidden',
            'lg:block',
            showMap ? 'lg:col-span-7' : 'lg:col-span-12',
          )}
        >
          <div className={cx('grid gap-4 pb-2', !showMap && 'lg:grid-cols-2')}>
            {error ? (
              <div className="col-span-full">
                <ErrorState message={describeError(error, 'Could not load the ride feed.')} onRetry={reload} />
              </div>
            ) : loading ? (
              [0, 1, 2].map((i) => <SkeletonCard key={i} />)
            ) : rides.length === 0 ? (
              <EmptyState
                className="col-span-full"
                icon={University}
                title={
                  filtersDirty
                    ? buildEmptyTitle({ city, homeCity, university, date, areaInput, femaleOnly, direction })
                    : `No rides in ${city} yet`
                }
                description={
                  filtersDirty
                    ? 'Try clearing your filters, picking another date, or post the ride yourself to fill your empty seats.'
                    : 'Be the first: post a ride and other students heading your way will find it here.'
                }
                action={
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <Link to="/post-ride" className="btn btn-primary">
                      <Plus size={16} aria-hidden="true" />
                      Post a Ride
                    </Link>
                    {filtersDirty && (
                      <button type="button" className="btn btn-outline" onClick={resetFilters}>
                        <RotateCcw size={16} aria-hidden="true" />
                        Clear filters
                      </button>
                    )}
                  </div>
                }
              />
            ) : (
              sortedRides.map((ride) => (
                <RideCard
                  key={ride.id}
                  ride={ride}
                  distanceKm={distanceByRide.get(ride.id) ?? null}
                  driverRating={ratingsByDriver[ride.driver_id] ?? null}
                  onLocate={locate}
                  onHover={setHoveredRideId}
                  highlighted={focus?.id === ride.id || hoveredRideId === ride.id}
                />
              ))
            )}
          </div>
        </div>

        <div
          className={cx(
            'h-[calc(100vh-14rem)] min-h-[360px]',
            mobileView === 'map' ? 'block' : 'hidden',
            showMap ? 'lg:block' : 'lg:hidden',
            'lg:col-span-5 lg:h-full lg:min-h-0',
            'overflow-hidden rounded-2xl border border-line dark:border-white/[0.08]',
          )}
        >
          <RideMap
            rides={sortedRides}
            city={city}
            focus={focus}
            hoveredId={hoveredRideId}
            onSelect={locate}
            onUserLocation={setUserPos}
            className="h-full rounded-none border-0"
          />
        </div>
      </div>
      </>
      )}

      <RequestRideModal
        open={requestModalOpen}
        userId={user?.id}
        city={city}
        university={university || homeUniversity}
        onClose={() => setRequestModalOpen(false)}
        onCreated={() => {
          setRequestModalOpen(false)
          toast.show('Your ride request is live!', 'success')
          reload()
        }}
      />
    </div>
  )
}
