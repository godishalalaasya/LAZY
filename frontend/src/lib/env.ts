/**
 * Central place for reading environment variables.
 *
 * Vite only exposes variables that start with `VITE_`. Both values below are
 * safe to ship to the browser: the anon key is protected by Row Level Security,
 * while the Gemini API key stays in Supabase as a server-side secret.
 */

const rawUrl = import.meta.env.VITE_SUPABASE_URL ?? ''
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

export const supabaseUrl = rawUrl.trim()
export const supabaseAnonKey = rawKey.trim()

/**
 * True only when real values are present. The placeholders from
 * `.env.example` keep it false, which puts the app into demo mode instead of
 * crashing when Supabase is not set up yet.
 */
export const isSupabaseConfigured =
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project-ref') &&
  supabaseAnonKey.length > 20 &&
  !supabaseAnonKey.includes('your-anon-key')
