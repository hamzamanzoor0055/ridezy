import { useState } from 'react'
import { useToast } from '@/context/ToastContext'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { describeError } from '@/lib/errors'
import { cx } from '@/lib/format'
import { GoogleIcon } from '@/components/ui/icons'

/**
 * "Continue with Google". Hands the browser to Supabase's OAuth flow; the
 * session is picked up from the redirect back, so nothing else to do here on
 * success. `redirectTo` is where Supabase drops the user afterwards — the
 * onboarding modal (if needed) runs wherever they land.
 */
export default function GoogleButton({ redirectTo = '/rides', className }) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const start = async () => {
    if (!isSupabaseConfigured) {
      toast.show('Connect Supabase first — copy .env.example to .env and add your project keys.', 'error')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${redirectTo}` },
    })
    if (error) {
      setBusy(false)
      toast.show(describeError(error, 'Could not start Google sign-in.'), 'error')
    }
    // On success the browser navigates away, so `busy` intentionally stays.
  }

  return (
    <button type="button" onClick={start} disabled={busy} className={cx('btn btn-outline w-full', className)}>
      <GoogleIcon size={18} />
      {busy ? 'Redirecting…' : 'Continue with Google'}
    </button>
  )
}
