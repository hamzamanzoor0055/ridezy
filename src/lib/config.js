/**
 * App-wide feature flags. All default to the least-restrictive free setup;
 * flip them via `.env` when ready to tighten requirements.
 */

/**
 * When true, registration requires a university email ending in .edu or .edu.pk.
 * Defaults to false so personal emails can register (flagged unverified).
 */
export const REQUIRE_UNI_EMAIL = import.meta.env.VITE_REQUIRE_UNI_EMAIL === 'true'

export const UNI_EMAIL_PATTERN = /\.edu(\.pk)?$/i
