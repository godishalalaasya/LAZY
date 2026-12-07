import type {
  AnswerEvaluation,
  AnswerVerdict,
  LessonDetail,
  LessonStep,
} from '../types/lesson'

/**
 * Demo-mode versions of the hint and evaluation Edge Functions.
 *
 * With Supabase configured, the real Gemini functions do this work. Without
 * credentials, these small heuristics keep the full Phase 5 flow usable:
 * ask for a hint, check an answer, see a verdict and move on.
 *
 * They are intentionally simple. They are not a grading system and never claim
 * to be one — the real evaluator is the AI function.
 */

const STOP_WORDS = new Set(
  `the a an and or but if then than that this these those is are was were be been being of to in on for with as at by from it its you your we our they their can could should would will what which who how why when where do does did not no yes about into over under after before next last one two part idea answer question step whiteboard checkpoint explain why work works`.split(
    /\s+/,
  ),
)

/** Pull meaningful words out of a sentence for the demo keyword match. */
function wordsFrom(text: string): string[] {
  return text.toLowerCase().match(/[a-z][a-z0-9'-]{3,}/g) ?? []
}

function findStep(lesson: LessonDetail, stepNumber: number): LessonStep | null {
  return lesson.steps[stepNumber - 1] ?? null
}

function keywordsFor(step: LessonStep): string[] {
  const text = [
    step.title,
    step.explanation,
    step.checkpointQuestion ?? '',
    ...step.elements.flatMap((element) => {
      if (element.type === 'text') return [element.content]
      if (element.type === 'equation') return [element.content]
      if (element.type === 'diagram') return [element.shape]
      return []
    }),
  ]

  const unique = new Set<string>()

  for (const word of text.flatMap(wordsFrom)) {
    if (!STOP_WORDS.has(word)) unique.add(word)
  }

  return [...unique].slice(0, 24)
}

function hintFor(step: LessonStep, mode: LessonDetail['mode']): string {
  const checkpoint = step.checkpointQuestion ?? 'the checkpoint'
  const equation = step.elements.find(
    (element): element is Extract<LessonStep['elements'][number], { type: 'equation' }> =>
      element.type === 'equation',
  )

  if (mode === 'homework') {
    return equation
      ? `Focus on one move at a time. The board shows ${equation.content}. What is the first step you tried?`
      : `Don't aim for the whole solution yet. Re-read “${step.title}” and tell me the first move you would try.`
  }

  return equation
    ? `Look at the board: ${equation.content}. Which part of that matches the checkpoint “${checkpoint}”?`
    : `Make the question smaller: “${checkpoint}”. What is the first idea in “${step.title}” you can explain in your own words?`
}

/** A progressive hint that points at the step without giving the answer. */
export function buildDemoHint(
  lesson: LessonDetail,
  stepNumber: number,
): string {
  const step = findStep(lesson, stepNumber)

  if (!step) {
    return 'Look at the current whiteboard step and try explaining the first idea in your own words.'
  }

  return hintFor(step, lesson.mode)
}

/** Approximate evaluation so the demo flow works without Gemini. */
export function evaluateDemoAnswer(
  lesson: LessonDetail,
  stepNumber: number,
  answer: string,
): AnswerEvaluation {
  const step = findStep(lesson, stepNumber)

  if (!step) {
    return {
      verdict: 'incorrect',
      feedback: 'That step is not available. Reload the lesson and try again.',
      hint: null,
      followUpQuestion: null,
      canAdvance: false,
    }
  }

  const cleaned = answer.trim()
  const normalized = cleaned.toLowerCase()
  const answerWords = new Set(wordsFrom(cleaned))
  const matches = keywordsFor(step).filter((word) => answerWords.has(word))
  const saysDontKnow =
    /^(i\s+)?(don'?t|do not)\s+know\b|^no idea\b|^idk\b|^not sure\b/i.test(
      normalized,
    )

  let verdict: AnswerVerdict = 'incorrect'

  if (!saysDontKnow) {
    // Two matching ideas, or one match plus a clear sentence, is a strong demo
    // answer. Short symbolic answers such as "2x + 2" or "y first" get partial
    // credit because keyword matching cannot read mathematics.
    const looksSymbolic = /[=+\-^√∫]|\d/.test(cleaned)

    if (matches.length >= 2) {
      verdict = 'correct'
    } else if (
      matches.length === 1 ||
      cleaned.length <= 3 ||
      (looksSymbolic && cleaned.length <= 40)
    ) {
      verdict = 'partial'
    }
  }

  // Homework mode is stricter: a partial attempt stays on the step.
  const canAdvance =
    verdict === 'correct' || (verdict === 'partial' && lesson.mode !== 'homework')

  const matchedLabel = matches.slice(0, 2).join(' and ')

  const feedback =
    verdict === 'correct'
      ? `That is correct. You connected your answer to “${step.title}” clearly.`
      : verdict === 'partial'
        ? matchedLabel
          ? `You are on the right track — ${matchedLabel} is part of the idea. Add one more detail or explain why.`
          : 'You are on the right track, but the answer is still missing the key idea from the whiteboard. Add one concrete detail.'
        : 'Not quite yet. Re-read the checkpoint and the whiteboard, then try the first small step.'

  return {
    verdict,
    feedback,
    hint: verdict === 'correct' ? null : hintFor(step, lesson.mode),
    followUpQuestion:
      verdict === 'correct'
        ? 'Can you explain why that works?'
        : step.checkpointQuestion
          ? 'Which part of the checkpoint can you answer first?'
          : null,
    canAdvance,
  }
}
