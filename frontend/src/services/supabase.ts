import { createClient } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from '../lib/env'

/**
 * The shared Supabase client.
 *
 * It is `null` in demo mode (no credentials in `.env`), so every caller has to
 * check first. `services/lessonService.ts` does that and falls back to the
 * browser-only demo store.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        // Keep the student signed in across refreshes.
        persistSession: true,
        autoRefreshToken: true,
        // Needed for magic links and email confirmation redirects.
        detectSessionInUrl: true,
      },
    })
  : null
