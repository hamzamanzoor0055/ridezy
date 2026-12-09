import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { FullScreenLoader } from '@/components/ui/States'
import Navbar from '@/components/layout/Navbar'
import MobileBottomNav from '@/components/layout/MobileBottomNav'
import OnboardingModal from '@/components/auth/OnboardingModal'

/**
 * Everything behind the sign-in wall. Unauthenticated visitors are sent to
 * /login, remembering where they were heading so the redirect is never a
 * dead end.
 */
export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullScreenLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />
  return <Outlet />
}

export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 flex-col pb-20 md:pb-0">
        <Outlet />
      </main>
      <MobileBottomNav />
      {/* Blocking one-step profile completion for Google sign-ins. */}
      <OnboardingModal />
    </div>
  )
}
