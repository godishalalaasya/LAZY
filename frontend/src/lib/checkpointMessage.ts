import type { AnswerEvaluation } from '../types/lesson'

/**
 * Turn structured checkpoint feedback into one chat message.
 *
 * The chat stores plain text, so the verdict becomes a short opening line and
 * the optional hint/question become separate paragraphs. This keeps the saved
 * conversation readable and gives the next tutor reply useful context.
 */
export function formatEvaluationMessage(evaluation: AnswerEvaluation): string {
  const heading =
    evaluation.verdict === 'correct'
      ? 'Checkpoint passed.'
      : evaluation.verdict === 'partial'
        ? 'Checkpoint: almost there.'
        : 'Checkpoint: not quite yet.'

  const parts = [`${heading} ${evaluation.feedback}`]

  if (evaluation.hint) parts.push(`Hint: ${evaluation.hint}`)
  if (evaluation.followUpQuestion) {
    parts.push(`Think about this next: ${evaluation.followUpQuestion}`)
  }

  return parts.join('\n\n')
}
