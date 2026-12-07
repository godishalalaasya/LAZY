import type { CreateLessonInput, LessonStep } from '../types/lesson'

/**
 * Build the tutor's first chat message for an AI-generated lesson.
 * The plan itself comes from the Lesson Planner; this is just the greeting
 * that sits beside step 1.
 */
export function buildLessonIntro(
  input: CreateLessonInput,
  firstStep: LessonStep,
): string {
  const opening =
    input.mode === 'homework'
      ? `Let's work on ${input.topic}. Show me your attempt first, and I'll guide you with hints instead of giving the answer away.`
      : input.mode === 'exam'
        ? `We're preparing ${input.topic} for an exam. We'll revise the key idea, then test it with a practice question.`
        : `Welcome! We'll build ${input.topic} from the ground up, one small step at a time.`

  const checkpoint =
    firstStep.checkpointQuestion ??
    'Tell me what you already know about it — even a guess helps.'

  return `${opening}\n\nStart with step 1 on the whiteboard: “${firstStep.title}”. ${checkpoint}`
}
