import { describe, expect, it } from 'vitest'
import {
  aiEvaluationSchema,
  aiHintSchema,
  aiLessonSchema,
  aiTutorReplySchema,
  toAnswerEvaluation,
  toLessonSteps,
} from '../aiSchemas'

/**
 * Tests for the Zod contracts guarding AI output (Phase 12).
 * A malformed AI response must fail validation instead of reaching the UI.
 */

function makeStep(number: number) {
  return {
    step: number,
    title: `Step ${number}`,
    explanation: 'An explanation.',
    elements: [{ type: 'text', content: 'Hello' }],
    checkpoint_question: null,
  }
}

function makeLesson() {
  return {
    title: 'Fractions',
    steps: [makeStep(1), makeStep(2), makeStep(3)],
  }
}

describe('aiLessonSchema', () => {
  it('accepts a valid three-step lesson', () => {
    const result = aiLessonSchema.safeParse(makeLesson())
    expect(result.success).toBe(true)
  })

  it('trims whitespace and keeps a missing checkpoint as optional', () => {
    const lesson = makeLesson()
    lesson.title = '  Fractions  '
    const parsed = aiLessonSchema.parse(lesson)
    expect(parsed.title).toBe('Fractions')
  })

  it('rejects fewer than three steps', () => {
    const lesson = makeLesson()
    lesson.steps = lesson.steps.slice(0, 2)
    expect(aiLessonSchema.safeParse(lesson).success).toBe(false)
  })

  it('rejects more than eight steps', () => {
    const lesson = makeLesson()
    lesson.steps = Array.from({ length: 9 }, (_, index) => makeStep(index + 1))
    expect(aiLessonSchema.safeParse(lesson).success).toBe(false)
  })

  it('rejects a blank title', () => {
    const lesson = makeLesson()
    lesson.title = '   '
    expect(aiLessonSchema.safeParse(lesson).success).toBe(false)
  })

  it('rejects an unknown whiteboard element type', () => {
    const lesson = makeLesson()
    // @ts-expect-error deliberately invalid type for the test
    lesson.steps[0].elements = [{ type: 'video', url: 'https://example.com' }]
    expect(aiLessonSchema.safeParse(lesson).success).toBe(false)
  })

  it('rejects a graph with fewer than two points', () => {
    const lesson = makeLesson()
    // @ts-expect-error deliberately invalid element for the test
    lesson.steps[0].elements = [{ type: 'graph', data: [1] }]
    expect(aiLessonSchema.safeParse(lesson).success).toBe(false)
  })

  it('rejects steps with no elements', () => {
    const lesson = makeLesson()
    lesson.steps[0].elements = []
    expect(aiLessonSchema.safeParse(lesson).success).toBe(false)
  })
})

describe('toLessonSteps', () => {
  it('renumbers steps sequentially and maps snake_case fields', () => {
    const lesson = makeLesson()
    lesson.steps[0].step = 7
    lesson.steps[1].checkpoint_question = '  What is 1/2 + 1/4?  ' as never
    const plan = aiLessonSchema.parse(lesson)
    const steps = toLessonSteps(plan)

    expect(steps.map((step) => step.step)).toEqual([1, 2, 3])
    expect(steps[1].checkpointQuestion).toBe('What is 1/2 + 1/4?')
    expect(steps[0].checkpointQuestion).toBeNull()
  })
})

describe('aiTutorReplySchema', () => {
  it('accepts a reply with optional page sources', () => {
    const parsed = aiTutorReplySchema.parse({
      reply: '  A fraction shows equal parts.  ',
      sources: [{ pageNumber: 3, snippet: 'A fraction has a numerator.' }],
    })
    expect(parsed.reply).toBe('A fraction shows equal parts.')
    expect(parsed.sources).toHaveLength(1)
  })

  it('rejects a blank reply and out-of-range page numbers', () => {
    expect(aiTutorReplySchema.safeParse({ reply: '   ' }).success).toBe(false)
    expect(
      aiTutorReplySchema.safeParse({
        reply: 'Answer',
        sources: [{ pageNumber: 0, snippet: 'bad' }],
      }).success,
    ).toBe(false)
  })
})

describe('aiHintSchema and aiEvaluationSchema', () => {
  it('validates a hint', () => {
    expect(aiHintSchema.safeParse({ hint: 'Try drawing a number line.' }).success).toBe(true)
    expect(aiHintSchema.safeParse({ hint: '' }).success).toBe(false)
  })

  it('accepts each verdict and rejects unknown verdicts', () => {
    for (const verdict of ['correct', 'partial', 'incorrect']) {
      expect(
        aiEvaluationSchema.safeParse({
          verdict,
          feedback: 'Good work.',
          can_advance: verdict === 'correct',
        }).success,
      ).toBe(true)
    }

    expect(
      aiEvaluationSchema.safeParse({
        verdict: 'maybe',
        feedback: 'Hmm.',
        can_advance: false,
      }).success,
    ).toBe(false)
  })

  it('converts snake_case evaluation to camelCase UI fields', () => {
    const parsed = aiEvaluationSchema.parse({
      verdict: 'partial',
      feedback: ' Close! ',
      hint: ' Check the denominator. ',
      follow_up_question: ' What comes next? ',
      can_advance: false,
    })
    const evaluation = toAnswerEvaluation(parsed)

    expect(evaluation).toEqual({
      verdict: 'partial',
      feedback: 'Close!',
      hint: 'Check the denominator.',
      followUpQuestion: 'What comes next?',
      canAdvance: false,
    })
  })

  it('turns blank optional fields into null', () => {
    const parsed = aiEvaluationSchema.parse({
      verdict: 'correct',
      feedback: 'Yes!',
      hint: '   ',
      follow_up_question: null,
      can_advance: true,
    })
    expect(toAnswerEvaluation(parsed).hint).toBeNull()
    expect(toAnswerEvaluation(parsed).followUpQuestion).toBeNull()
  })
})
