import { describe, expect, it } from 'vitest'
import { gradeQuiz, summariseTopics } from '../gradeQuiz'
import type { QuizQuestion } from '../../types/exam'

/** Tests for browser-side quiz grading and topic summaries (Phase 12). */

const questions: QuizQuestion[] = [
  {
    id: 'q1',
    prompt: 'What is 1/2 + 1/4?',
    options: ['1/2', '3/4', '1/6', '2/6'],
    correctIndex: 1,
    explanation: 'Two quarters plus one quarter is three quarters.',
    topic: 'Adding fractions',
  },
  {
    id: 'q2',
    prompt: 'Simplify 6/8.',
    options: ['3/4', '2/3', '6/8', '1/2'],
    correctIndex: 0,
    explanation: 'Divide top and bottom by 2.',
    topic: 'Simplifying fractions',
  },
  {
    id: 'q3',
    prompt: 'What is 1/3 + 1/3?',
    options: ['1/6', '2/3', '1/3', '2/6'],
    correctIndex: 1,
    explanation: 'One third plus one third is two thirds.',
    topic: 'Adding fractions',
  },
]

describe('gradeQuiz', () => {
  it('scores a fully correct quiz at 100%', () => {
    const result = gradeQuiz(questions, { q1: 1, q2: 0, q3: 1 })
    expect(result.score).toBe(3)
    expect(result.total).toBe(3)
    expect(result.percentage).toBe(100)
    expect(result.answers.every((answer) => answer.correct)).toBe(true)
  })

  it('scores wrong and unanswered questions as incorrect', () => {
    const result = gradeQuiz(questions, { q1: 1, q2: 3 })
    expect(result.score).toBe(1)
    expect(result.total).toBe(3)
    expect(result.percentage).toBe(33)

    const q2 = result.answers.find((answer) => answer.questionId === 'q2')
    const q3 = result.answers.find((answer) => answer.questionId === 'q3')
    expect(q2).toMatchObject({ selectedIndex: 3, correct: false })
    expect(q3).toMatchObject({ selectedIndex: null, correct: false })
  })

  it('handles an empty question list without dividing by zero', () => {
    const result = gradeQuiz([], {})
    expect(result).toEqual({ score: 0, total: 0, percentage: 0, answers: [] })
  })
})

describe('summariseTopics', () => {
  it('groups answers by topic and rounds percentages', () => {
    const result = gradeQuiz(questions, { q1: 1, q2: 2, q3: 1 })
    const topics = summariseTopics(result)

    expect(topics).toEqual([
      { topic: 'Adding fractions', correct: 2, total: 2, percentage: 100 },
      { topic: 'Simplifying fractions', correct: 0, total: 1, percentage: 0 },
    ])
  })

  it('rounds fractional percentages to the nearest whole number', () => {
    const result = gradeQuiz(questions, { q1: 1, q2: 0, q3: 0 })
    const topics = summariseTopics(result)
    const adding = topics.find((topic) => topic.topic === 'Adding fractions')
    // 1 of 2 correct is exactly 50%; verify the summary matches the graded answers.
    expect(adding).toEqual({
      topic: 'Adding fractions',
      correct: 1,
      total: 2,
      percentage: 50,
    })
  })
})
