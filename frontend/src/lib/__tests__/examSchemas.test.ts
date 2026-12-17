import { describe, expect, it } from 'vitest'
import {
  generatedQuizSchema,
  parseSaveProgressResult,
  quizQuestionSchema,
  saveProgressResultSchema,
} from '../examSchemas'

/** Tests for the Exam Prep response validators (Phase 12). */

const QUIZ_ID = '11111111-1111-4111-8111-111111111111'
const DOC_ID = '22222222-2222-4222-8222-222222222222'

function makeQuestion(index: number) {
  return {
    id: `q${index}`,
    prompt: 'What is 1/2 + 1/4?',
    options: ['1/2', '3/4', '1/6', '2/6'],
    correctIndex: 1,
    explanation: 'Convert 1/2 to 2/4, then add 1/4 to get 3/4.',
    topic: 'Adding fractions',
  }
}

function makeGeneratedQuiz() {
  return {
    quizId: QUIZ_ID,
    title: 'Fractions quiz',
    subject: 'Maths',
    topic: 'Fractions',
    difficulty: 'beginner',
    documentId: DOC_ID as string | null,
    sourceFilename: 'fractions.pdf' as string | null,
    topics: [
      {
        name: 'Adding fractions',
        summary: 'Find a common denominator.',
        priority: 'high',
        sourcePages: [1, 2],
      },
      {
        name: 'Simplifying fractions',
        summary: 'Divide top and bottom by the same number.',
        priority: 'medium',
        sourcePages: [],
      },
    ],
    revisionPlan: [
      {
        day: 1,
        title: 'Warm up',
        focus: 'Adding fractions',
        tasks: ['Read pages 1-2', 'Try three examples'],
        minutes: 25,
      },
      {
        day: 2,
        title: 'Practice',
        focus: 'Simplifying fractions',
        tasks: ['Complete five questions'],
        minutes: 30,
      },
    ],
    questions: [makeQuestion(1), makeQuestion(2), makeQuestion(3)],
    createdAt: '2026-12-17T10:00:00.000Z',
  }
}

describe('generatedQuizSchema', () => {
  it('accepts a valid quiz response', () => {
    const result = generatedQuizSchema.safeParse(makeGeneratedQuiz())
    expect(result.success).toBe(true)
  })

  it('maps quizId to id on the typed record', () => {
    const quiz = generatedQuizSchema.parse(makeGeneratedQuiz())
    expect(quiz.id).toBe(QUIZ_ID)
    expect(quiz.questions).toHaveLength(3)
    expect(quiz.sourceFilename).toBe('fractions.pdf')
  })

  it('accepts a standalone quiz with no document', () => {
    const quiz = makeGeneratedQuiz()
    quiz.documentId = null
    quiz.sourceFilename = null
    expect(generatedQuizSchema.safeParse(quiz).success).toBe(true)
  })

  it('rejects a malformed uuid', () => {
    const quiz = makeGeneratedQuiz()
    quiz.quizId = 'not-a-uuid'
    expect(generatedQuizSchema.safeParse(quiz).success).toBe(false)
  })

  it('rejects fewer than two topics or revision sessions', () => {
    const quiz = makeGeneratedQuiz()
    quiz.topics = quiz.topics.slice(0, 1)
    expect(generatedQuizSchema.safeParse(quiz).success).toBe(false)

    const quiz2 = makeGeneratedQuiz()
    quiz2.revisionPlan = quiz2.revisionPlan.slice(0, 1)
    expect(generatedQuizSchema.safeParse(quiz2).success).toBe(false)
  })

  it('rejects fewer than three questions', () => {
    const quiz = makeGeneratedQuiz()
    quiz.questions = quiz.questions.slice(0, 2)
    expect(generatedQuizSchema.safeParse(quiz).success).toBe(false)
  })
})

describe('quizQuestionSchema', () => {
  it('requires exactly four options and a correct index from 0 to 3', () => {
    expect(quizQuestionSchema.safeParse(makeQuestion(1)).success).toBe(true)

    const tooFew = { ...makeQuestion(1), options: ['A', 'B', 'C'] }
    expect(quizQuestionSchema.safeParse(tooFew).success).toBe(false)

    const badIndex = { ...makeQuestion(1), correctIndex: 4 }
    expect(quizQuestionSchema.safeParse(badIndex).success).toBe(false)
  })

  it('rejects negative or fractional correct indexes', () => {
    expect(
      quizQuestionSchema.safeParse({ ...makeQuestion(1), correctIndex: -1 }).success,
    ).toBe(false)
    expect(
      quizQuestionSchema.safeParse({ ...makeQuestion(1), correctIndex: 1.5 }).success,
    ).toBe(false)
  })
})

describe('saveProgressResultSchema', () => {
  it('accepts a valid server result and converts progress rows', () => {
    const payload = {
      score: 2,
      total: 3,
      percentage: 67,
      progress: [
        {
          topic: 'Adding fractions',
          subject: 'Maths',
          masteryLevel: 67,
          attempts: 1,
          correct: 2,
          updatedAt: '2026-12-17T10:05:00.000Z',
        },
      ],
    }

    expect(saveProgressResultSchema.safeParse(payload).success).toBe(true)
    const parsed = parseSaveProgressResult(payload)
    expect(parsed.percentage).toBe(67)
    expect(parsed.progress[0]).toMatchObject({
      topic: 'Adding fractions',
      masteryLevel: 67,
    })
  })

  it('rejects out-of-range scores and mastery values', () => {
    expect(
      saveProgressResultSchema.safeParse({
        score: 1,
        total: 3,
        percentage: 101,
        progress: [],
      }).success,
    ).toBe(false)

    expect(
      saveProgressResultSchema.safeParse({
        score: 1,
        total: 3,
        percentage: 33,
        progress: [
          {
            topic: 'Fractions',
            subject: 'Maths',
            masteryLevel: 150,
            attempts: 1,
            correct: 1,
            updatedAt: '2026-12-17T10:05:00.000Z',
          },
        ],
      }).success,
    ).toBe(false)
  })

  it('throws through parseSaveProgressResult on bad input', () => {
    expect(() => parseSaveProgressResult({ score: 'two' })).toThrow()
  })
})
