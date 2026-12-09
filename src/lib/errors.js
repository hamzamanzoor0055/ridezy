/**
 * Turns Supabase / PostgREST errors into a sentence a user can act on.
 * Database functions in supabase/schema.sql raise plain-English messages
 * (e.g. "Not enough seats available"), which are passed through as-is.
 */

const AUTH_MESSAGES = {
  invalid_credentials: 'Incorrect email or password.',
  email_not_confirmed: 'Please confirm your email address before signing in.',
  user_already_exists: 'An account with this email already exists. Try logging in instead.',
  user_exists: 'An account with this email already exists. Try logging in instead.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  weak_password: 'That password is too easy to guess. Use at least 8 characters.',
  session_expired: 'Your session has expired. Please sign in again.',
  reauthentication_needed: 'For your security, please sign out and sign back in before changing your password.',
}

const DATABASE_MESSAGES = {
  // unique_violation
  23505: 'You already have a request for this ride.',
  // check_violation
  23514: 'Some of those values are not valid.',
  // insufficient_privilege — also used by the RPCs when the caller is not allowed
  42501: "You're not allowed to do that.",
  // row not found for .single()
  PGRST116: 'We could not find that.',
}

export function describeError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback

  const message = String(error.message ?? '')

  // fetch() itself failed: offline, blocked, or wrong SUPABASE_URL
  if (error instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(message)) {
    return 'Could not reach the server. Check your connection and try again.'
  }

  if (AUTH_MESSAGES[error.code]) return AUTH_MESSAGES[error.code]
  if (DATABASE_MESSAGES[error.code]) return DATABASE_MESSAGES[error.code]

  // "Password should be at least 6 characters" and similar auth rules
  if (/password should be at least/i.test(message)) return 'Your password needs at least 6 characters.'

  return message || fallback
}
