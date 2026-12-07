import type { Session } from '@supabase/supabase-js'
import { useEffect, useState, type ReactNode } from 'react'
import { isSupabaseConfigured } from '../lib/env'
import {
  fetchProfile,
  signInWithPassword,
  signOutUser,
  signUpWithPassword,
  updateProfileRecord,
} from '../services/authService'
import { supabase } from '../services/supabase'
import type { Profile, ProfilePreferences } from '../types/profile'
import { AuthContext, type AuthContextValue } from './authContext'

/**
 * Holds the signed-in student and their profile.
 *
 * Supabase keeps the session in localStorage and emits events when it changes,
 * so this provider simply mirrors that state for the rest of the app.
 * Without Supabase credentials the app runs in "demo mode": no account is
 * required and lessons stay in sessionStorage.
 */

export function AuthProvider({ children }: { children: ReactNode }) {
  const isDemo = !isSupabaseConfigured
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  // Demo mode has nothing to restore, so it starts ready immediately.
  const [loading, setLoading] = useState(!isDemo)

  // 1. Restore the saved session and listen for sign-in / sign-out events.
  useEffect(() => {
    if (!supabase) return

    let active = true

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) console.error('Could not restore the Supabase session:', error)
      setSession(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      // A signed-out or expired session must not keep showing the old name.
      if (!nextSession) setProfile(null)
      setLoading(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // 2. Load the profile whenever the signed-in user changes.
  const userId = session?.user.id ?? null

  useEffect(() => {
    if (!supabase || !userId) return

    let active = true

    fetchProfile(userId)
      .then((nextProfile) => {
        if (active) setProfile(nextProfile)
      })
      .catch((error) => {
        console.error('Could not load the profile:', error)
        if (active) setProfile(null)
      })

    return () => {
      active = false
    }
  }, [userId])

  const emailName = session?.user.email?.split('@')[0] ?? ''
  const displayName = profile?.username?.trim() || emailName || 'Student'

  async function signIn(email: string, password: string) {
    await signInWithPassword(email, password)
  }

  async function signUp(email: string, password: string, username: string) {
    return signUpWithPassword(email, password, username)
  }

  async function signOut() {
    await signOutUser()
    setSession(null)
    setProfile(null)
  }

  async function updateProfile(changes: {
    username?: string | null
    preferences?: ProfilePreferences
  }) {
    if (!userId) throw new Error('Sign in before saving profile changes.')
    const nextProfile = await updateProfileRecord(userId, changes)
    setProfile(nextProfile)
  }

  const value: AuthContextValue = {
    user: session?.user ?? null,
    session,
    profile,
    loading,
    isDemo,
    displayName,
    avatarInitial: displayName.charAt(0).toUpperCase(),
    signIn,
    signUp,
    signOut,
    updateProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
