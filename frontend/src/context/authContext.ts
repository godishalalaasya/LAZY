import type { Session, User } from '@supabase/supabase-js'
import { createContext } from 'react'
import type { SignUpResult } from '../services/authService'
import type { Profile, ProfilePreferences } from '../types/profile'

/**
 * The auth value shared by the whole app.
 * It lives in its own file so `<AuthProvider>` is the only component exported
 * from the provider file (which keeps Fast Refresh working).
 */
export interface AuthContextValue {
  user: User | null
  session: Session | null
  profile: Profile | null
  /** True while the saved session is being restored on first load. */
  loading: boolean
  /** True when Supabase credentials are missing (no real accounts). */
  isDemo: boolean
  displayName: string
  avatarInitial: string
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, username: string) => Promise<SignUpResult>
  signOut: () => Promise<void>
  updateProfile: (changes: {
    username?: string | null
    preferences?: ProfilePreferences
  }) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
