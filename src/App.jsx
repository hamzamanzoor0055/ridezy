import { Route, Routes } from 'react-router-dom'
import { isSupabaseConfigured } from '@/lib/supabase'
import NativeBridge from '@/components/NativeBridge'
import PublicLayout from '@/components/layout/PublicLayout'
import AppLayout, { RequireAuth } from '@/components/layout/AppLayout'
import LandingPage from '@/pages/LandingPage'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import RideFeedPage from '@/pages/RideFeedPage'
import RideDetailsPage from '@/pages/RideDetailsPage'
import PostRidePage from '@/pages/PostRidePage'
import MyRidesPage from '@/pages/MyRidesPage'
import ProfilePage from '@/pages/ProfilePage'
import NotFoundPage from '@/pages/NotFoundPage'

/** Visible until the Supabase keys are added — explains why auth fails. */
function ConfigNotice() {
  if (isSupabaseConfigured) return null
  return (
    <div className="border-b border-amber-500/30 bg-amber-500/10">
      <p className="mx-auto max-w-7xl px-4 py-2.5 text-xs font-semibold text-amber-800 sm:px-6 lg:px-8 dark:text-amber-300">
        Supabase is not configured yet — copy <code className="font-bold">.env.example</code> to{' '}
        <code className="font-bold">.env</code>, add your project URL and anon key, then restart the dev server.
      </p>
    </div>
  )
}

export default function App() {
  return (
    <>
      <NativeBridge />
      <ConfigNotice />
      <Routes>
        {/* Public: landing, auth. The navbar switches with the session. */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Protected: everything behind the sign-in wall. RequireAuth is the
            ProtectedRoute — it redirects unauthenticated visitors to /login
            (remembering where they were heading) and gates on profile load. */}
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/rides" element={<RideFeedPage />} />
            <Route path="/rides/:id" element={<RideDetailsPage />} />
            <Route path="/post" element={<PostRidePage />} />
            <Route path="/post-ride" element={<PostRidePage />} />
            <Route path="/my-rides" element={<MyRidesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>
      </Routes>
    </>
  )
}
