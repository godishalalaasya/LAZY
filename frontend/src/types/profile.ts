/**
 * The subset of the profile preferences the Settings page can edit.
 * Preferences are stored as JSON, so new options can be added without a migration.
 */
export interface ProfilePreferences {
  voiceReplies?: boolean
  autoHints?: boolean
}

/** The app-friendly version of a row from `public.profiles`. */
export interface Profile {
  id: string
  username: string | null
  preferences: ProfilePreferences
  createdAt: string
}
