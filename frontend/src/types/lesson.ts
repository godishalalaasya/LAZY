/**
 * Shared lesson types.
 *
 * Phase 1 only uses these for mock data. Later phases will extend them to
 * match the JSON returned by the AI and the rows stored in Supabase.
 */

export type LearningMode = 'topic' | 'homework' | 'exam'

export interface LessonSummary {
  id: string
  title: string
  subject: string
  mode: LearningMode
  /** Percentage complete, 0–100. */
  progress: number
  step: number
  totalSteps: number
  lastOpened: string
}
