import { Link, Navigate } from 'react-router-dom'
import { ArrowRight, Calendar, Check, GraduationCap, MapPin, Search, Sparkles, Users, Wallet } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { usePageTitle } from '@/hooks'
import Avatar from '@/components/ui/Avatar'
import RouteLine from '@/components/rides/RouteLine'
import { WhatsAppIcon } from '@/components/ui/icons'

const STEPS = [
  {
    icon: GraduationCap,
    title: 'Select Your Campus',
    text: 'Pick your city and university. The feed only shows rides on the routes students actually take — yours.',
  },
  {
    icon: Search,
    title: 'Find or Post a Ride',
    text: 'Browse upcoming rides on a live map or as a list, or publish your own and split the fuel cost.',
  },
  {
    icon: WhatsAppIcon,
    title: 'Connect & Go on WhatsApp',
    text: 'Once the driver accepts your request, the WhatsApp chat unlocks with a pre-filled message. Pack your bag.',
  },
]

const HIGHLIGHTS = [
  {
    icon: Wallet,
    title: 'Split fuel costs',
    text: 'Share the fare with classmates heading the same way. Four seats, one tank, everyone saves.',
  },
  {
    icon: Users,
    title: 'Travel with fellow students',
    text: 'No strangers, no haggling — just your campus community commuting at the same hours you do.',
  },
  {
    icon: MapPin,
    title: 'Map-based pickup discovery',
    text: 'Drivers drop a pin and passengers see exactly where to meet. No more "I am near the blue gate".',
  },
]

// A sample ride for the hero card — purely presentational.
const DEMO_RIDE = { direction: 'to_uni', pickup_area: 'Bahria Town, Phase 7', university: 'NUST' }

function Step({ icon: Icon, index, title, text }) {
  return (
    <li className="card relative p-7">
      <span
        className="absolute top-5 right-6 text-6xl font-extrabold text-teal/10 select-none"
        aria-hidden="true"
      >
        {index}
      </span>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-tint text-teal-text">
        <Icon size={24} strokeWidth={2} aria-hidden="true" />
      </span>
      <h3 className="mt-5 text-lg font-bold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
    </li>
  )
}

function Highlight({ icon: Icon, title, text }) {
  return (
    <div className="card p-7">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-tint text-teal-text">
        <Icon size={24} strokeWidth={2} aria-hidden="true" />
      </span>
      <h3 className="mt-5 text-lg font-bold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
    </div>
  )
}

/** Static hero card: what a ride looks like on Ridezy. */
function HeroCard() {
  return (
    <div className="card relative p-6 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name="Ayesha Khan" size={44} className="ring-line" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">Ayesha Khan</p>
            <p className="truncate text-xs text-ink-faint">NUST · Suzuki Cultus</p>
          </div>
        </div>
        <span className="chip shrink-0">
          <GraduationCap size={13} className="text-teal-text" aria-hidden="true" />
          To University
        </span>
      </div>

      <RouteLine ride={DEMO_RIDE} className="mt-5" />

      <div className="mt-5 grid grid-cols-3 gap-x-3 gap-y-2 border-t border-line pt-4">
        {[
          { icon: Calendar, label: 'Today, 8:30 AM' },
          { icon: Users, label: '3 seats left' },
          { icon: Wallet, label: 'Rs. 150 / seat' },
        ].map(({ icon: Icon, label }) => (
          <div key={label} className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink-soft">
            <Icon size={14} className="shrink-0 text-teal-text" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </div>
        ))}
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

        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:px-8 lg:pt-24 lg:pb-28">
          <div className="animate-fade-up">
            <span className="chip bg-accent-tint text-teal-text">
              <Sparkles size={14} aria-hidden="true" />
              Carpooling, built for campuses
            </span>
            <h1 className="mt-5 text-4xl leading-[1.08] font-extrabold tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Every Journey <span className="text-teal">Starts Together.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">
              Ridezy connects university students commuting the same route every day. Grab a seat in a
              classmate&apos;s car, split the fuel cost, and arrive together.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn btn-primary btn-lg">
                Get Started
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a href="#how-it-works" className="btn btn-outline btn-lg">
                See how it works
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
              {['No booking fees', 'Campus-only communities', 'One-tap WhatsApp connect'].map((point) => (
                <li key={point} className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
                  <Check size={15} className="text-teal-text" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md animate-fade-up lg:max-w-none" aria-hidden="true">
            <HeroCard />
            {/* Floating confirmations, echoing the two moments that matter. */}
            <div className="card absolute -top-6 -right-3 flex items-center gap-2.5 px-4 py-3 shadow-pop animate-float sm:-right-6">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-tint text-teal-text">
                <Check size={18} strokeWidth={2.6} aria-hidden="true" />
              </span>
              <p className="text-xs font-bold text-ink">Seat request accepted</p>
            </div>
            <div
              className="card absolute -bottom-7 -left-3 flex items-center gap-2.5 px-4 py-3 shadow-pop animate-float sm:-left-6 [animation-delay:1.6s]"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <WhatsAppIcon size={17} />
              </span>
              <p className="text-xs font-bold text-ink">WhatsApp chat unlocked</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---- How it works ---- */}
      <section id="how-it-works" className="border-t border-line bg-surface/50">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold tracking-widest text-teal-text uppercase">How it works</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Three steps between you and the front seat
            </h2>
            <p className="mt-4 text-ink-soft">
              No phone numbers exchanged until a ride is confirmed, no fare haggling. Just classmates and a shared
              route.
            </p>
          </div>
          <ol className="mt-14 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <Step key={step.title} {...step} index={index + 1} />
            ))}
          </ol>
        </div>
      </section>

      {/* ---- Why Ridezy ---- */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold tracking-widest text-teal-text uppercase">Why Ridezy</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Built for the daily campus commute
            </h2>
            <p className="mt-4 text-ink-soft">
              Cheaper than ride-hailing, safer than hitching, and kinder to the planet than driving alone.
            </p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {HIGHLIGHTS.map((highlight) => (
              <Highlight key={highlight.title} {...highlight} />
            ))}
          </div>
        </div>
      </section>

      {/* ---- Final call to action ---- */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-line bg-navy px-6 py-14 text-center shadow-pop sm:px-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-teal/25 blur-3xl"
            />
            <h2 className="relative text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Ready to ride together?
            </h2>
            <p className="relative mx-auto mt-3 max-w-xl text-base text-slate-300">
              Join Ridezy free and never stress about the commute again — your next ride is probably being posted
              right now.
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
