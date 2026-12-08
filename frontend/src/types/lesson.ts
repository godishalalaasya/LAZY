/**
 * Shared lesson types.
 *
 * Phase 1 used these for mock dashboard data. Phase 2 extends them so the
 * lesson prototype can hold a full lesson, its whiteboard steps and chat.
 * Later phases will map them to the JSON returned by the AI and Supabase rows.
 */

export type LearningMode = 'topic' | 'homework' | 'exam'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

/**
 * A single item the whiteboard knows how to draw.
 *
 * `unknown` exists for forward compatibility. If an older app version opens a
 * lesson that uses an element type added later, the schema turns that element
 * into an `unknown` item instead of rejecting the whole lesson. The whiteboard
 * shows a friendly placeholder for it.
 */
export type WhiteboardElement =
  | { type: 'text'; content: string }
  | { type: 'equation'; content: string }
  | { type: 'graph'; data: number[] }
  | { type: 'diagram'; shape: string }
  | { type: 'unknown'; originalType: string }

export interface LessonStep {
  /** 1-based step number, matching the AI contract. */
  step: number
  title: string
  explanation: string
  elements: WhiteboardElement[]
  checkpointQuestion: string | null
}

export interface ChatMessage {
  id: string
  role: 'student' | 'tutor'
  content: string
  /**
   * Page references attached to a tutor reply (Phase 7). Optional because older
   * demo lessons were saved before citations existed.
   */
  sources?: SourceReference[]
  createdAt: string
}

/** A page citation under a tutor reply, pointing at an uploaded document. */
export interface SourceReference {
  pageNumber: number
  snippet: string
}

export interface LessonDetail {
  id: string
  title: string
  subject: string
  topic: string
  mode: LearningMode
  difficulty: Difficulty
  /** 1-based index of the current step. */
  currentStep: number
  steps: LessonStep[]
  messages: ChatMessage[]
}

export interface CreateLessonInput {
  subject: string
  topic: string
  mode: LearningMode
  difficulty: Difficulty
}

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

export type AnswerVerdict = 'correct' | 'partial' | 'incorrect'

/**
 * Structured feedback from the `evaluate-answer` function.
 * The camelCase shape is what the UI uses; the server returns snake_case.
 */
export interface AnswerEvaluation {
  verdict: AnswerVerdict
  feedback: string
  hint: string | null
  followUpQuestion: string | null
  canAdvance: boolean
}

/** Evaluation plus the step it belongs to, so it cannot leak onto another step. */
export interface AnswerEvaluationState extends AnswerEvaluation {
  stepNumber: number
}
