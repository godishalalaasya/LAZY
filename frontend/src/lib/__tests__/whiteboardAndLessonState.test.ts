import { describe, expect, it } from 'vitest'
import { parseLessonState } from '../lessonState'
import { normalizeWhiteboardElements } from '../whiteboardElements'

/**
 * Tests for graceful whiteboard / lesson-state parsing (Phase 12).
 * One strange element must never hide the rest of the lesson.
 */

describe('normalizeWhiteboardElements', () => {
  it('keeps all four known element types intact', () => {
    const elements = normalizeWhiteboardElements([
      { type: 'text', content: 'A fraction is part of a whole.' },
      { type: 'equation', content: '\\frac{1}{2} + \\frac{1}{4} = \\frac{3}{4}' },
      { type: 'graph', data: [0, 1, 4, 9] },
      { type: 'diagram', shape: 'right triangle' },
    ])

    expect(elements).toEqual([
      { type: 'text', content: 'A fraction is part of a whole.' },
      { type: 'equation', content: '\\frac{1}{2} + \\frac{1}{4} = \\frac{3}{4}' },
      { type: 'graph', data: [0, 1, 4, 9] },
      { type: 'diagram', shape: 'right triangle' },
    ])
  })

  it('turns a known type with broken data into an unknown placeholder', () => {
    const elements = normalizeWhiteboardElements([
      { type: 'text', content: '' },
      { type: 'graph', data: 'not an array' },
    ])

    expect(elements).toEqual([
      { type: 'unknown', originalType: 'text' },
      { type: 'unknown', originalType: 'graph' },
    ])
  })

  it('turns a future element type into an unknown placeholder with a safe label', () => {
    const elements = normalizeWhiteboardElements([
      { type: 'three-d-model', payload: { anything: true } },
    ])

    expect(elements).toEqual([{ type: 'unknown', originalType: 'three-d-model' }])
  })

  it('trims and caps the original type label', () => {
    const longType = `  ${'x'.repeat(100)}  `
    const elements = normalizeWhiteboardElements([{ type: longType }])
    expect(elements).toEqual([{ type: 'unknown', originalType: 'x'.repeat(40) }])
  })

  it('drops values that are not objects or have no usable type', () => {
    const elements = normalizeWhiteboardElements([
      null,
      'text',
      42,
      [],
      {},
      { type: 123 },
      { type: '   ' },
      { content: 'no type' },
    ])

    expect(elements).toEqual([])
  })
})

describe('parseLessonState', () => {
  it('parses a valid stored lesson and normalises its elements', () => {
    const steps = parseLessonState({
      steps: [
        {
          step: 1,
          title: 'Intro',
          explanation: 'Let us begin.',
          elements: [
            { type: 'text', content: 'Hello' },
            { type: 'hologram', data: {} },
          ],
          checkpointQuestion: '  Ready?  ',
        },
      ],
    })

    expect(steps).not.toBeNull()
    expect(steps?.[0].elements).toEqual([
      { type: 'text', content: 'Hello' },
      { type: 'unknown', originalType: 'hologram' },
    ])
    expect(steps?.[0].checkpointQuestion).toBe('Ready?')
  })

  it('turns a blank checkpoint into null', () => {
    const steps = parseLessonState({
      steps: [
        {
          step: 1,
          title: 'Intro',
          explanation: 'Let us begin.',
          elements: [],
          checkpointQuestion: '   ',
        },
      ],
    })

    expect(steps?.[0].checkpointQuestion).toBeNull()
  })

  it('returns null for invalid structures instead of throwing', () => {
    expect(parseLessonState(null)).toBeNull()
    expect(parseLessonState({})).toBeNull()
    expect(parseLessonState({ steps: [] })).toBeNull()
    expect(
      parseLessonState({
        steps: [{ step: 0, title: 'Bad', explanation: 'Step must be >= 1', elements: [] }],
      }),
    ).toBeNull()
    expect(
      parseLessonState({
        steps: [{ step: 1, title: 'Bad', explanation: 'Elements must be an array', elements: 'x' }],
      }),
    ).toBeNull()
  })
})
