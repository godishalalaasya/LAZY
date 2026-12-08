/**
 * Map a free-text diagram description to one of the safe, built-in drawings.
 *
 * The AI never sends SVG or code — only a short label like "right triangle with
 * legs a and b". Matching is keyword-based and deterministic. The order matters:
 * "unit circle with an angle" must pick the circle before the broad "angle"
 * pattern, and "sine wave graph" must pick the wave before "graph".
 */

export type DiagramKind =
  | 'triangle'
  | 'circle'
  | 'wave'
  | 'number-line'
  | 'flow'
  | 'bars'
  | 'molecule'
  | 'axes'
  | 'generic'

const diagramMatchers: { kind: DiagramKind; pattern: RegExp }[] = [
  {
    kind: 'triangle',
    pattern: /\b(triangle|trigonometry|trigonometric|hypotenuse|pythagoras|pythagorean)\b/i,
  },
  {
    kind: 'circle',
    pattern: /\b(circle|unit circle|radian|radians|arc|sector|angle)\b/i,
  },
  {
    kind: 'wave',
    pattern:
      /\b(wave|sine|sinusoid|sinusoidal|cosine|frequency|amplitude|period|oscillation|oscillating)\b/i,
  },
  {
    kind: 'number-line',
    pattern: /\b(number[- ]line|interval|inequality|inequalities)\b/i,
  },
  {
    kind: 'flow',
    pattern:
      /\b(flow|flowchart|cycle|process|sequence|stages?|steps?|chain|loop)\b/i,
  },
  {
    kind: 'bars',
    pattern: /\b(bar|bars|bar chart|histogram|distribution)\b/i,
  },
  {
    kind: 'molecule',
    pattern: /\b(molecule|molecular|atom|atoms|bond|bonds|compound)\b/i,
  },
  {
    // Generic graph language comes last because it is the broadest.
    kind: 'axes',
    pattern:
      /\b(axes|axis|coordinate|cartesian|graph|parabola|curve|slope|function)\b/i,
  },
]

/** Pick the best built-in diagram for a free-text shape description. */
export function detectDiagramKind(shape: string): DiagramKind {
  const match = diagramMatchers.find(({ pattern }) => pattern.test(shape))
  return match?.kind ?? 'generic'
}
