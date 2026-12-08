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
  /** Page citations for a tutor reply (added in Phase 7). */
  sources?: unknown
  created_at: string
}

/** Shape of a row in `public.documents`. */
export interface DocumentRow {
  id: string
  user_id: string
  filename: string
  file_path: string
  mime_type: string
  size_bytes: number
  page_count: number
  created_at: string
  updated_at: string
}

/** Shape of a row in `public.document_chunks`. */
export interface DocumentChunkRow {
  id: string
  document_id: string
  page_number: number
  chunk_index: number
  content: string
  created_at: string
}

/** Shape of a row in `public.quizzes` (Phase 9). */
export interface QuizRow {
  id: string
  user_id: string
  lesson_id: string | null
  document_id: string | null
  title: string
  subject: string
  topic: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  source_filename: string | null
  topics: unknown
  revision_plan: unknown
  questions: unknown
  created_at: string
}

/** Shape of a row in `public.quiz_attempts` (Phase 9). */
export interface QuizAttemptRow {
  id: string
  quiz_id: string
  user_id: string
  answers: unknown
  score: number
  total: number
  created_at: string
}

/** Shape of a row in `public.learning_progress` (Phase 9). */
export interface LearningProgressRow {
  id: string
  user_id: string
  topic: string
  subject: string
  mastery_level: number
  attempts: number
  correct: number
  created_at: string
  updated_at: string
}
