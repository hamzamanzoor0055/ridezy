import { Link, Navigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  CircleCheck,
  GraduationCap,
  Leaf,
  MapPin,
  MessageCircle,
  Navigation,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { usePageTitle } from '@/hooks'
import Avatar from '@/components/ui/Avatar'
import DriverRatingBadge from '@/components/ui/DriverRatingBadge'
import VerifiedStudentBadge from '@/components/ui/VerifiedStudentBadge'
import RouteLine from '@/components/rides/RouteLine'
import { WhatsAppIcon } from '@/components/ui/icons'

const STEPS = [
  {
    icon: GraduationCap,
    title: 'Pick Your Campus',
    text: 'Select your city and exact campus — including split campuses like Bahria E-8 & H-11, NUST H-12, and FAST H-11. .edu / .edu.pk emails earn a Verified Student badge.',
  },
  {
    icon: Search,
    title: 'Browse, Request, or Post',
    text: 'Explore Available Rides on an interactive OpenStreetMap view, filter for Female-Only rides, post a Ride Request, or drop a pickup pin to publish your own trip.',
  },
  {
    icon: MessageCircle,
    title: 'Chat & Unlock WhatsApp',
    text: 'Coordinate pickup stops with real-time notifications and in-app chat. Once a seat is accepted, WhatsApp unlocks with a pre-filled trip message.',
  },
  {
    icon: Navigation,
    title: 'Track, Rate & Save',
    text: 'Follow your soonest trip from the Next Up banner through live status updates, rate your driver afterward, and track Rs. earned, spent, and CO₂ saved.',
  },
]

const FEATURES = [
  {
    icon: MapPin,
    title: 'OpenStreetMap Routes & Pickup Pins',
    text: 'Drivers drop an exact pickup pin with road-route previews and suggested fares. Passengers drop optional pickup pins along the way that bend the shared map and Google Maps directions.',
  },
  {
    icon: ArrowLeftRight,
    title: 'Available Rides & Ride Requests',
    text: 'A two-way campus board: claim an open seat from the feed, or post a Ride Request so drivers heading your direction can turn it into an offer in one tap.',
  },
  {
    icon: ShieldCheck,
    title: 'Female-Only Filter & Student Badges',
    text: 'Drivers can mark rides as Female-Only and passengers can filter for them directly in the feed. Confirmed .edu and .edu.pk accounts display a Verified Student badge.',
  },
  {
    icon: Bell,
    title: 'Real-Time Alerts & In-App Chat',
    text: 'Stay synced with live notifications for seat requests, acceptances, trip starts, chat messages, and new ratings — plus a private booking chat drawer right inside Ridezy.',
  },
  {
    icon: WhatsAppIcon,
    title: 'Privacy-First WhatsApp Handoff',
    text: 'Phone numbers stay private until a booking is accepted. Once confirmed, launch WhatsApp in one tap with the route, date, time, and seat count already filled in.',
  },
  {
    icon: Star,
    title: 'Lifecycle Tracking, Ratings & Stats',
    text: 'Track trips from Open to In Progress to Completed with a Next Up banner on your feed, leave 1–5 star driver reviews, and monitor completed trips, Rs. earned/spent, and CO₂ saved.',
  },
]

// Sample ride for the hero preview — mirrors a real RideCard with current campus data.
const DEMO_RIDE = {
  direction: 'to_uni',
  pickup_area: 'Bahria Town, Phase 7',
  university: 'Bahria University — E-8 Campus',
}

function Step({ icon: Icon, index, title, text }) {
  return (
    <li className="card relative p-6">
      <span
        className="absolute top-4 right-5 text-5xl font-extrabold text-teal/12 select-none"
        aria-hidden="true"
      >
        {index}
      </span>
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent-tint text-teal-text">
        <Icon size={22} strokeWidth={2} aria-hidden="true" />
      </span>
      <h3 className="mt-5 text-base font-bold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
    </li>
  )
}

function FeatureCard({ icon: Icon, title, text }) {
  return (
    <article className="card p-6">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent-tint text-teal-text">
        <Icon size={22} strokeWidth={2} aria-hidden="true" />
      </span>
      <h3 className="mt-5 text-base font-bold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
    </article>
  )
}

/** Presentational hero preview mirroring the real app's Next Up strip, Ride Card, map route, and stats. */
function HeroPreview() {
  return (
    <div className="space-y-3">
      {/* Compact Next Up preview strip */}
      <div className="card flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-bold text-teal-text ring-1 ring-inset ring-accent/25">
            <Calendar size={11} strokeWidth={2.5} aria-hidden="true" />
            Next Up
          </span>
          <span className="truncate text-xs font-semibold text-ink">
            Bahria Town → Bahria E-8
          </span>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-ink-soft tabular-nums">
          Today · 8:30 AM
        </span>
      </div>

      {/* Main Ride Card preview */}
      <div className="card relative p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <Avatar name="Muhammad Ahmed" size={44} className="ring-line" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-sm font-bold text-ink">Muhammad Ahmed</p>
              <VerifiedStudentBadge verified size={15} />
              <DriverRatingBadge rating={{ average: 4.9, count: 14 }} />
            </div>
            <p className="truncate text-xs text-ink-faint">Bahria E-8 · Suzuki Cultus</p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="chip shrink-0">
            <GraduationCap size={13} className="text-teal-text" aria-hidden="true" />
            To University
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-500/30 dark:text-emerald-400">
            <Check size={12} strokeWidth={2.6} aria-hidden="true" />
            Open
          </span>
        </div>

        <RouteLine ride={DEMO_RIDE} className="mt-4" />

        {/* Lightweight route-map strip preview */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-elevated/70 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-ink-soft">
            <MapPin size={14} className="shrink-0 text-teal-text" aria-hidden="true" />
            <span className="truncate">OpenStreetMap route · 1 pickup pin</span>
          </div>
          <span className="shrink-0 text-xs font-bold text-teal-text tabular-nums">18.4 km</span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-4">
          {[
            { icon: Calendar, label: 'Today · 8:30 AM' },
            { icon: Users, label: '3 seats left' },
            { icon: Wallet, label: 'Rs. 150 / seat' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
              <Icon size={14} className="shrink-0 text-teal-text" aria-hidden="true" />
              <span className="whitespace-nowrap">{label}</span>
            </div>
          ))}
        </div>

        {/* Coordination status pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 text-xs font-semibold text-ink-soft">
            <MessageCircle size={13} className="text-teal-text" aria-hidden="true" />
            In-App Chat
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <WhatsAppIcon size={13} />
            WhatsApp Unlocked
          </span>
        </div>
      </div>

      {/* Compact commuter stats strip preview */}
      <div className="card flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-text tabular-nums">
          <CircleCheck size={13} aria-hidden="true" />
          18 completed trips
        </span>
        <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
          <span className="text-emerald-700 dark:text-emerald-400">Rs. 2,700 earned</span>
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
            <Leaf size={13} aria-hidden="true" />
            42.5 kg CO₂
          </span>
        </div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  const { user, loading } = useAuth()
  usePageTitle()

  // Signed-in visitors belong in the app, not on the marketing page — and a
  // Google redirect may drop them here first (Supabase falls back to the Site
  // URL when a redirect_to is not allow-listed).
  if (!loading && user) return <Navigate to="/rides" replace />

  return (
    <>
      {/* ---- Hero ---- */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 left-1/2 h-105 w-[52rem] -translate-x-1/2 rounded-full bg-teal/15 blur-3xl" />
          <div className="absolute top-48 -right-24 h-72 w-72 rounded-full bg-teal/10 blur-3xl" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:pt-24 lg:pb-28">
          <div className="animate-fade-up">
            <span className="chip bg-accent-tint text-teal-text">
              <Sparkles size={14} aria-hidden="true" />
              Built for university commutes across Pakistan
            </span>
            <h1 className="mt-5 text-4xl leading-[1.08] font-extrabold tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Every Journey <span className="text-teal">Starts Together.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              Ridezy connects students heading to and from the same campus. Explore live OpenStreetMap
              routes, post a ride or a ride request, chat in real time, and split fuel costs cleanly.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn btn-primary btn-lg">
                Get Started
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a href="#how-it-works" className="btn btn-outline btn-lg">
                See how it works
              </a>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2">
              {[
                'Zero booking fees',
                'Verified .edu.pk student badges',
                'Live map, in-app chat & WhatsApp handoff',
              ].map((point) => (
                <li key={point} className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
                  <Check size={15} className="shrink-0 text-teal-text" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div className="mx-auto w-full max-w-md animate-fade-up lg:max-w-none" aria-hidden="true">
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* ---- How it works ---- */}
      <section id="how-it-works" className="border-t border-line bg-surface/50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold tracking-widest text-teal-text uppercase">How it works</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              From pickup pin to campus gate in four steps
            </h2>
            <p className="mt-4 text-ink-soft">
              Coordinate safely inside Ridezy first — phone numbers only unlock on WhatsApp once a
              driver accepts your seat request.
            </p>
          </div>
          <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <Step key={step.title} {...step} index={index + 1} />
            ))}
          </ol>
        </div>
      </section>

      {/* ---- Features ---- */}
      <section id="features" className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold tracking-widest text-teal-text uppercase">Features</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Everything built for the daily campus run
            </h2>
            <p className="mt-4 text-ink-soft">
              Real-time route discovery, safety filters, live chat, ratings, and commuter savings —
              all in one place.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <FeatureCard key={feature.title} {...feature} />
            ))}
          </div>
        </div>
      </section>

      {/* ---- Final call to action ---- */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-line bg-navy px-6 py-12 text-center shadow-pop sm:px-12 sm:py-14 dark:bg-surface">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-teal/25 blur-3xl"
            />
            <h2 className="relative text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Ready to share your campus commute?
            </h2>
            <p className="relative mx-auto mt-3 max-w-xl text-base text-slate-300">
              Sign up free with Google or email, pick your campus, and browse or post rides in under
              a minute.
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="btn btn-primary btn-lg">
                Create your account
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="btn btn-lg border border-white/25 text-white hover:bg-white/10"
              >
                Log in
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
