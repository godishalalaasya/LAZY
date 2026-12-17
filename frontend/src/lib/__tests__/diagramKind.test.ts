import { describe, expect, it } from 'vitest'
import { detectDiagramKind } from '../diagramKind'

/** Tests for the deterministic shape matcher used by SVG diagrams (Phase 12). */

describe('detectDiagramKind', () => {
  it('picks triangles for trigonometry descriptions', () => {
    expect(detectDiagramKind('a right triangle with hypotenuse c')).toBe('triangle')
    expect(detectDiagramKind('Pythagorean theorem')).toBe('triangle')
  })

  it('prefers circle over angle and wave over graph', () => {
    expect(detectDiagramKind('unit circle with an angle')).toBe('circle')
    expect(detectDiagramKind('sine wave graph')).toBe('wave')
  })

  it('recognises the remaining built-in shapes', () => {
    expect(detectDiagramKind('number line showing an inequality')).toBe('number-line')
    expect(detectDiagramKind('water cycle flowchart')).toBe('flow')
    expect(detectDiagramKind('bar chart of results')).toBe('bars')
    expect(detectDiagramKind('water molecule with bonds')).toBe('molecule')
    expect(detectDiagramKind('parabola on a coordinate plane')).toBe('axes')
  })

  it('falls back to generic for unknown or empty descriptions', () => {
    expect(detectDiagramKind('a labelled sketch of a cell')).toBe('generic')
    expect(detectDiagramKind('')).toBe('generic')
  })

  it('matches whole words only', () => {
    // "arc" should not match inside "march", and "angle" inside "rectangle".
    expect(detectDiagramKind('march schedule')).toBe('generic')
    expect(detectDiagramKind('rectangle')).toBe('generic')
  })
})
