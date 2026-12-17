import type { ProfileRow } from '../types/database'
import type { Profile, ProfilePreferences } from '../types/profile'
import { supabase } from './supabase'

/**
 * Small wrappers around Supabase Auth.
 *
 * Keeping these here (instead of calling `supabase.auth` all over the UI)
 * means error messages can be made friendly in one place.
 */

export interface SignUpResult {
  /** True when Supabase is set to require email confirmation. */
  needsEmailConfirmation: boolean
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add your project URL and anon key to frontend/.env.')
  }
  return supabase
}

function messageOf(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: unknown }).message
    if (typeof message === 'string') return message
  }
  return ''
}

/** Turn Supabase's technical errors into something a student can act on. */
export function describeAuthError(error: unknown): string {
  const message = messageOf(error)
  const lower = message.toLowerCase()

  if (lower.includes('invalid login credentials')) {
    return 'Email or password is incorrect.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address, then sign in again.'
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.'
  }
  if (lower.includes('password should be at least')) {
    return 'Use a password with at least 6 characters.'
  }
  if (lower.includes('rate limit') || lower.includes('security purposes')) {
    return 'Too many attempts. Wait a minute and try again.'
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Could not reach Supabase. Check your internet connection.'
  }

  return message || 'Something went wrong. Please try again.'
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  const { error } = await requireClient().auth.signInWithPassword({ email, password })
  if (error) throw new Error(describeAuthError(error))
}

export async function signUpWithPassword(
  email: string,
  password: string,
  username: string,
): Promise<SignUpResult> {
  const { data, error } = await requireClient().auth.signUp({
    email,
    password,
    options: {
      // The database trigger reads this to fill in profiles.username.
      data: { username },
      // Where the confirmation link should return to. BASE_URL includes the
      // deploy sub-path (for example `/LAZY/`) or `/` at the domain root.
      emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}login`,
    },
  })

  if (error) throw new Error(describeAuthError(error))

  // With email confirmation enabled, Supabase returns a user but no session.
  return { needsEmailConfirmation: !data.session }
}

export async function signOutUser(): Promise<void> {
  const { error } = await requireClient().auth.signOut()
  if (error) throw new Error(describeAuthError(error))
}

/** Convert a snake_case database row into the camelCase shape the UI uses. */
export function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    username: row.username,
    preferences: (row.preferences ?? {}) as ProfilePreferences,
    createdAt: row.created_at,
  }
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await requireClient()
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw new Error(describeAuthError(error))
  return data ? toProfile(data as ProfileRow) : null
}

export async function updateProfileRecord(
  userId: string,
  changes: { username?: string | null; preferences?: ProfilePreferences },
): Promise<Profile> {
  // Upsert instead of update: if the signup trigger ever failed to create the
  // profile row, saving settings will create it now rather than erroring.
  const { data, error } = await requireClient()
    .from('profiles')
    .upsert({ id: userId, ...changes }, { onConflict: 'id' })
    .select()
    .single()

  if (error) throw new Error(describeAuthError(error))
  return toProfile(data as ProfileRow)
}
