import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { fetchMyProfile } from '@/lib/rides'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [profileReady, setProfileReady] = useState(true)
  const userId = session?.user?.id ?? null

  // Restore the session on load, then follow every sign-in, sign-out and
  // token refresh. The callback only stores state; it must not await other
  // Supabase calls, which can deadlock the auth client.
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    let active = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session)
      })
      .finally(() => {
        if (active) setAuthReady(true)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession)
    })

    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])

  // Load the profile whenever the signed-in user changes.
  useEffect(() => {
    if (!userId) {
      setProfile(null)
      setProfileReady(true)
      return undefined
    }
    let active = true
    setProfileReady(false)
    fetchMyProfile().then(({ profile: next, error }) => {
      if (!active) return
      if (error) console.error('Could not load profile:', error.message)
      setProfile(error ? null : next)
      setProfileReady(true)
    })
    return () => {
      active = false
    }
  }, [userId])

  // The Google redirect leaves the session in the URL. Once it has been
  // stored, strip it so a refresh or a shared link doesn't reuse stale tokens.
  useEffect(() => {
    if (!session) return
    const { pathname, search, hash } = window.location
    if (!hash.includes('access_token') && !/[?&]code=/.test(search)) return
    const params = new URLSearchParams(search)
    for (const key of ['code', 'error', 'error_description']) params.delete(key)
    const query = params.toString()
    window.history.replaceState(window.history.state, '', `${pathname}${query ? `?${query}` : ''}`)
  }, [session])

  const refreshProfile = useCallback(async () => {
    if (!userId) return
    const { profile: next } = await fetchMyProfile()
    setProfile(next)
  }, [userId])

  const signOut = useCallback(() => supabase.auth.signOut(), [])

  const loading = !authReady || (Boolean(userId) && !profileReady)

  // Google only supplies a name and an avatar, so those users finish their
  // profile once, in a blocking modal, before using the app.
  const needsOnboarding =
    Boolean(userId) &&
    authReady &&
    profileReady &&
    Boolean(!profile || !profile.whatsapp_number || !profile.city || !profile.university)

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, profile, loading, needsOnboarding, refreshProfile, signOut }),
    [session, profile, loading, needsOnboarding, refreshProfile, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
