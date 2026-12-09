import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** False until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set (see .env.example). */
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * The one Supabase client for the whole app.
 *
 * The defaults already do what we want: the session is persisted in
 * localStorage, tokens refresh in the background, and a session returned by
 * the Google redirect is picked up from the URL on start-up.
 */
export const supabase = createClient(
  // Placeholders keep createClient() from throwing while the app shows its
  // setup notice; nothing is requested unless isSupabaseConfigured is true.
  url || 'https://placeholder.supabase.co',
  anonKey || 'placeholder-anon-key',
)
