import type {
  ChatMessage,
  CreateLessonInput,
  Difficulty,
  LessonDetail,
  LessonStep,
  LearningMode,
  LessonSummary,
  WhiteboardElement,
} from '../types/lesson'
import { recentLessons } from './mock'

/**
 * Message IDs must stay unique across page reloads because messages are stored
 * in sessionStorage. A module-level counter resets on refresh and would collide
 * with the saved conversation, so use a random UUID per message.
 */
function createMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `mock-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function mockMessage(role: ChatMessage['role'], content: string): ChatMessage {
  return {
    id: createMessageId(),
    role,
    content,
    createdAt: new Date().toISOString(),
  }
}

/** Public helper so the lesson page can append messages to the mock store. */
export function createChatMessage(
  role: ChatMessage['role'],
  content: string,
): ChatMessage {
  return mockMessage(role, content)
}

// A hand-written lesson so the prototype has one fully fleshed-out example.
const doubleIntegration: LessonDetail = {
  id: 'double-integration',
  title: 'Understanding Double Integration',
  subject: 'Mathematics',
  topic: 'Double Integration',
  mode: 'topic',
  difficulty: 'beginner',
  currentStep: 2,
  steps: [
    {
      step: 1,
      title: 'From one integral to two',
      explanation:
        'A single integral adds up thin slices along a line. A double integral adds up tiny areas over a region, like stacking many thin strips side by side.',
      elements: [
        {
          type: 'text',
          content:
            'Think of a single integral as adding up infinitely many thin slices under a curve.',
        },
        {
          type: 'equation',
          content: '\\int_a^b f(x)\\,dx',
        },
        {
          type: 'diagram',
          shape: 'number line from a to b with the interval highlighted',
        },
      ],
      checkpointQuestion: 'In your own words, what does a single integral add up?',
    },
    {
      step: 2,
      title: 'The inner integral',
      explanation:
        'Work from the inside out. Integrate with respect to one variable while treating the other as a constant. That gives the area of one thin slice.',
      elements: [
        {
          type: 'text',
          content:
            'Start with the inner integral. Treat x as a constant and integrate with respect to y.',
        },
        {
          type: 'equation',
          content:
            '\\int_0^2 (x + y)\\,dy = \\left[xy + \\frac{y^2}{2}\\right]_0^2',
        },
        {
          type: 'text',
          content:
            'The result is still a function of x, ready for the outer integral.',
        },
      ],
      checkpointQuestion: 'Which variable do we integrate first in the inner integral?',
    },
    {
      step: 3,
      title: 'The power rule does the work',
      explanation:
        'The power rule reverses differentiation: raise the power by one, then divide by the new power. A constant of integration appears when the limits are not fixed.',
      elements: [
        {
          type: 'equation',
          content: '\\int 2x\\,dx = x^2 + C',
        },
        {
          type: 'text',
          content:
            'Check it by differentiating your answer. If you get back to 2x, the integral is correct.',
        },
      ],
      checkpointQuestion: 'What is ∫ 2x dx?',
    },
    {
      step: 4,
      title: 'Put the pieces together',
      explanation:
        'After the inner integral, you are left with a function of x. Now integrate that result between the outer limits to get the final volume.',
      elements: [
        {
          type: 'equation',
          content: '\\int_0^1 \\int_0^2 (x + y)\\,dy\\,dx',
        },
        {
          type: 'diagram',
          shape:
            'coordinate axes showing the rectangular region x from 0 to 1 and y from 0 to 2',
        },
        {
          type: 'text',
          content:
            'The inner integral gives 2x + 2. Now integrate that from 0 to 1 for the final answer.',
        },
      ],
      checkpointQuestion:
        'After integrating (x + y) with respect to y, what function of x remains?',
    },
    {
      step: 5,
      title: 'Read the result',
      explanation:
        'The final number is the volume under the surface over the chosen region. Double integrals appear in probability, physics and machine learning wherever we add up a quantity over an area.',
      elements: [
        {
          type: 'text',
          content:
            'The area under a growing curve is exactly what integration measures. This preview shows the shape of x².',
        },
        { type: 'graph', data: [0, 1, 4, 9, 16, 25] },
      ],
      checkpointQuestion: null,
    },
  ],
  messages: [
    mockMessage(
      'tutor',
      "Welcome to double integration. We'll build this up slowly — no giant formulas yet. What do you remember about a single integral?",
    ),
    mockMessage('student', "It's the area under a curve, I think."),
    mockMessage(
      'tutor',
      'Exactly. A double integral extends that idea to a two-dimensional region. Look at step 2 on the whiteboard, then tell me which variable we integrate first.',
    ),
  ],
}

const genericStepTitles: Record<string, string[]> = {
  photosynthesis: [
    'Why plants need light',
    'Inside the chloroplast',
    'The light-dependent reactions',
    'Water, oxygen and electrons',
    'The Calvin cycle',
    'Carbon fixation',
    'Limiting factors',
    'Exam-style summary',
  ],
  'quadratic-equations': [
    'What makes an equation quadratic?',
    'Factorising a quadratic',
    'Completing the square',
    'The quadratic formula',
  ],
  'newtons-laws': [
    'Forces change motion',
    "Newton's first law",
    "Newton's second law",
    "Newton's third law",
    'Putting the three laws together',
  ],
}

function equationFor(subject: string): string | null {
  switch (subject) {
    case 'Mathematics':
      return 'f(x) = x^2 + 2x + 1'
    case 'Physics':
      return 'F = m \\cdot a'
    case 'Chemistry':
      return '2H_2 + O_2 \\rightarrow 2H_2O'
    default:
      return null
  }
}

function buildGenericStep(
  topic: string,
  subject: string,
  title: string,
  index: number,
  total: number,
): LessonStep {
  const equation = equationFor(subject)
  const elements: WhiteboardElement[] = [
    {
      type: 'text',
      content: `We are looking at "${title}" as one piece of ${topic}. Start with the simplest example you can think of, then add one detail at a time.`,
    },
  ]

  if (equation && index % 2 === 1) {
    elements.push({ type: 'equation', content: equation })
  }

  if (index === total - 1) {
    elements.push({
      type: 'text',
      content:
        'If you can explain this step in one sentence, you are ready to move on.',
    })
  }

  return {
    step: index + 1,
    title,
    explanation: `${title} connects back to the big picture of ${topic}. Predict what happens next before you read on — that small pause is where learning happens.`,
    elements,
    checkpointQuestion:
      index === total - 1
        ? null
        : `What is one thing you already know about ${title.toLowerCase()}?`,
  }
}

function buildSeedLesson(summary: LessonSummary): LessonDetail {
  const titles =
    genericStepTitles[summary.id] ?? [
      'Getting oriented',
      'The core idea',
      'A worked example',
      'Check your understanding',
    ]

  const steps = titles.map((title, index) =>
    buildGenericStep(summary.title, summary.subject, title, index, titles.length),
  )

  const difficulty: Difficulty =
    summary.id === 'photosynthesis' || summary.id === 'newtons-laws'
      ? 'intermediate'
      : 'beginner'

  const currentStep = Math.min(Math.max(summary.step, 1), steps.length)
  const current = steps[currentStep - 1]

  return {
    id: summary.id,
    title: summary.title,
    subject: summary.subject,
    topic: summary.title,
    mode: summary.mode,
    difficulty,
    currentStep,
    steps,
    messages: [
      mockMessage('tutor', `Welcome back to ${summary.title}.`),
      mockMessage('student', "I'm ready to continue."),
      mockMessage(
        'tutor',
        `Let's pick up at step ${currentStep} — ${current.title}. Check the whiteboard and tell me what you notice.`,
      ),
    ],
  }
}

const customStepTitles = [
  'Start with what you know',
  'The core idea',
  'Try it with an example',
  'Check your understanding',
]

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'lesson'
  )
}

const modeIntroductions: Record<LearningMode, (topic: string) => string> = {
  topic: (topic) =>
    `Welcome! We're going to build ${topic} from the ground up. First, tell me what you already know — even a guess helps.`,
  homework: (topic) =>
    `Let's work on ${topic}. Show me your attempt first, and I'll give you a hint rather than the answer. What have you tried so far?`,
  exam: (topic) =>
    `We're preparing ${topic} for an exam. We'll revise the key idea, then finish with a practice question. Ready?`,
}

export function createCustomLesson(input: CreateLessonInput): LessonDetail {
  const equation = equationFor(input.subject)

  const steps = customStepTitles.map((title, index): LessonStep => {
    const elements: WhiteboardElement[] = []

    if (index === 0) {
      elements.push({
        type: 'text',
        content: `Before we dive into ${input.topic}, let's find your starting point. ${
          input.mode === 'homework'
            ? 'What have you tried so far?'
            : 'What do you already know about it?'
        }`,
      })
    }

    if (index === 1) {
      elements.push({
        type: 'text',
        content: `Here is the core idea behind ${input.topic}. We'll keep it small: one definition, one example, then a check.`,
      })
    }

    if (index === 2) {
      elements.push({
        type: 'text',
        content:
          'Try the example yourself before you read the next line. Even a wrong first attempt gives us something to work with.',
      })
    }

    if (index === 3) {
      elements.push({
        type: 'text',
        content: `You've reached the final step. Explain ${input.topic} in your own words — that is the real test.`,
      })
    }

    if (equation && index > 0 && index < 3) {
      elements.push({ type: 'equation', content: equation })
    }

    return {
      step: index + 1,
      title,
      explanation:
        index === 0
          ? `We'll start with the ideas you already have about ${input.topic}, then connect them to the formal definition.`
          : index === 1
            ? `This is the central idea of ${input.topic}. Keep it in one sentence before adding detail.`
            : index === 2
              ? `Now we apply the idea. Work through the first move yourself, then compare with the explanation.`
              : `Take a moment to summarise ${input.topic}. If you can teach it back, you understand it.`,
      elements,
      checkpointQuestion:
        index === 3
          ? null
          : index === 0
            ? `What do you already know about ${input.topic}?`
            : index === 1
              ? 'Can you describe the core idea in one sentence?'
              : 'What would you try first?',
    }
  })

  return {
    id: `${slugify(input.topic)}-${Date.now()}`,
    title:
      input.mode === 'homework'
        ? `Homework help: ${input.topic}`
        : `Understanding ${input.topic}`,
    subject: input.subject,
    topic: input.topic,
    mode: input.mode,
    difficulty: input.difficulty,
    currentStep: 1,
    steps,
    messages: [mockMessage('tutor', modeIntroductions[input.mode](input.topic))],
  }
}

export function buildSeedLessons(): LessonDetail[] {
  return recentLessons.map((summary) =>
    summary.id === 'double-integration'
      ? doubleIntegration
      : buildSeedLesson(summary),
  )
}

export function buildTutorReply(lesson: LessonDetail, studentText: string): string {
  const step = lesson.steps[lesson.currentStep - 1]

  if (!step) {
    return "Let's take the next step together. What would you like to look at?"
  }

  const text = studentText.toLowerCase()

  if (text.includes('hint') || text.includes('stuck') || text.includes('help')) {
    return `Here's a nudge: ${step.explanation} Try the checkpoint again — you're closer than you think.`
  }

  if (text.includes('example')) {
    const equation = step.elements.find(
      (element): element is Extract<WhiteboardElement, { type: 'equation' }> =>
        element.type === 'equation',
    )
    return equation
      ? 'The worked pattern is on the whiteboard. Compare its left and right sides, then try the checkpoint. I will not spell it out yet.'
      : 'Try the simplest possible case first. Strip away the extra detail, solve that, then add one piece back at a time.'
  }

  if (
    lesson.mode === 'homework' &&
    (text.includes('answer') || text.includes('solution'))
  ) {
    return "I won't jump straight to the answer — that's the homework rule. Tell me what you've tried so far and I'll point at the next move."
  }

  if (text.includes('next') || text.includes('ready') || text.includes('continue')) {
    const nextStep = Math.min(lesson.currentStep + 1, lesson.steps.length)
    return `Nice. When you're ready, use the arrow on the whiteboard to move to step ${nextStep}. I'll be right here.`
  }

  if (text.trim().endsWith('?')) {
    return `That's a good question. ${step.explanation} Does that help you answer the checkpoint?`
  }

  return step.checkpointQuestion
    ? `Good thinking. Let's connect that to the checkpoint: "${step.checkpointQuestion}" Take a guess — even a rough one helps.`
    : 'That is a useful observation. Try explaining the main idea in one sentence, then move on when it feels clear.'
}
