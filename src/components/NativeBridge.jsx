import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { SplashScreen } from '@capacitor/splash-screen'
import { useAuth } from '@/context/AuthContext'

const EXIT_ROUTES = new Set(['/rides', '/login', '/'])

/**
 * Native-only lifecycle hooks:
 *  - Hides the native splash screen once the React shell mounts.
 *  - Intercepts the Android hardware back button to walk React Router history
 *    and only exit the app from the root /rides or /login screens.
 */
export default function NativeBridge() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { user } = useAuth()

  const pathnameRef = useRef(pathname)
  const userRef = useRef(user)
  const navigateRef = useRef(navigate)

  useEffect(() => {
    pathnameRef.current = pathname
    userRef.current = user
    navigateRef.current = navigate
  }, [pathname, user, navigate])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined

    SplashScreen.hide().catch(() => {})

    const listenerPromise = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (EXIT_ROUTES.has(pathnameRef.current)) {
        CapApp.exitApp()
        return
      }
      const historyIdx = window.history.state?.idx ?? 0
      if (historyIdx > 0 || canGoBack) {
        navigateRef.current(-1)
      } else {
        navigateRef.current(userRef.current ? '/rides' : '/login', { replace: true })
      }
    })

    return () => {
      listenerPromise.then((handle) => handle.remove()).catch(() => {})
    }
  }, [])

  return null
}
