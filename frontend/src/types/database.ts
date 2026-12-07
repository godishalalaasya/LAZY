/** Shape of a row in `public.profiles`, as returned by Supabase. */
export interface ProfileRow {
  id: string
  username: string | null
  preferences: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

/** The JSON stored in `lessons.lesson_state`. Phase 3 stores the steps here. */
export interface LessonStateJson {
  steps?: unknown
}

/** Shape of a row in `public.lessons`. */
export interface LessonRow {
  id: string
  user_id: string
  title: string
  subject: string
  topic: string
  mode: 'topic' | 'homework' | 'exam'
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  current_step: number
  lesson_state: LessonStateJson | null
  created_at: string
  updated_at: string
}

/** Shape of a row in `public.messages`. */
export interface MessageRow {
  id: string
  lesson_id: string
  role: 'student' | 'tutor'
  content: string
  created_at: string
}
