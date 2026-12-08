import type { DocumentSummary } from '../types/document'
import type {
  CreateQuizInput,
  QuizQuestion,
  QuizRecord,
  QuizTopic,
  RevisionSession,
} from '../types/exam'

/**
 * A small hand-written quiz used only in demo mode.
 *
 * Real quizzes come from `generate-quiz`, which reads the uploaded document.
 * Without Supabase there is no AI, so this fallback teaches sound revision
 * habits and keeps the whole exam-prep flow clickable. The Exam Prep page says
 * so clearly instead of pretending these questions came from the student's PDF.
 */

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function makeQuestion(
  id: string,
  prompt: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  topic: string,
): QuizQuestion {
  return { id, prompt, options, correctIndex, explanation, topic }
}

function buildQuestionBank(focus: string): QuizQuestion[] {
  return [
    makeQuestion(
      'q1',
      `Which activity is the best test of whether you can recall ${focus} without support?`,
      [
        'Close your notes and explain it aloud',
        'Reread the chapter twice',
        'Highlight the key sentences',
        'Copy the summary into a new notebook',
      ],
      0,
      'Explaining from memory forces you to retrieve the idea. Rereading and highlighting feel productive but mostly test recognition.',
      focus,
    ),
    makeQuestion(
      'q2',
      `You finish reading a worked example on ${focus}. What should you do next?`,
      [
        'Read it again more slowly',
        'Copy every line exactly',
        'Cover the solution and try a similar question from scratch',
        'Move on and hope it stays',
      ],
      2,
      'A worked example only becomes useful when you can reproduce the method without seeing it. Try a nearby question with the solution covered.',
      focus,
    ),
    makeQuestion(
      'q3',
      `A ${focus} practice question goes wrong. What is the most useful next step?`,
      [
        'Check the answer and move on',
        'Find the exact step where your reasoning broke, then redo it',
        'Start a completely different topic',
        'Memorise the final answer',
      ],
      1,
      'The mistake marks the gap. Finding the first wrong step and redoing the question fixes the reasoning, not just the answer.',
      focus,
    ),
    makeQuestion(
      'q4',
      'What makes a revision session count as active recall?',
      [
        'Reading summaries',
        'Watching a revision video',
        'Highlighting your notes',
        'Writing what you remember before checking',
      ],
      3,
      'Active recall means producing the idea from memory first. Checking afterwards is what makes the gaps visible.',
      'Active recall',
    ),
    makeQuestion(
      'q5',
      `How should you use flashcards for ${focus}?`,
      [
        'Say the answer before turning the card over',
        'Read both sides repeatedly',
        'Sort them by colour',
        'Only study the cards you already know',
      ],
      0,
      'A flashcard works when you attempt the answer first. Reading both sides turns it into recognition practice.',
      'Active recall',
    ),
    makeQuestion(
      'q6',
      'You get stuck early in an exam question. What is the best move?',
      [
        'Spend all your remaining time on it',
        'Write anything and hope for method marks',
        'Leave a clear gap, earn easier marks, then return',
        'Erase your working',
      ],
      2,
      'Marks are usually easier elsewhere. Leave space, keep your working, and come back with a clearer head if time allows.',
      'Exam technique',
    ),
    makeQuestion(
      'q7',
      'How should you use a mark scheme after a past paper?',
      [
        'Only count the total',
        'Compare your wording to the accepted points and note what was missing',
        'Ignore it if you passed',
        'Memorise the model answer word for word',
      ],
      1,
      'The mark scheme shows the exact points examiners reward. Comparing your answer to those points turns a score into a plan.',
      'Exam technique',
    ),
    makeQuestion(
      'q8',
      'What is the best way to use the last five minutes of an exam?',
      [
        'Start a new question',
        'Rewrite your name',
        'Recheck every calculation from scratch',
        'Check that every question has an answer and units are included',
      ],
      3,
      'A final sweep catches blank questions, missing units and copied errors. Rechecking everything from scratch usually wastes the time.',
      'Exam technique',
    ),
    makeQuestion(
      'q9',
      'Which revision plan is most likely to work?',
      [
        'Short focused sessions with a recall check at the end',
        'One ten-hour session the night before',
        'Only revising the topics you already like',
        'Reading everything once without stopping',
      ],
      0,
      'Focused sessions with a recall check give your memory time to work and show you what still needs attention.',
      'Time management',
    ),
    makeQuestion(
      'q10',
      `You have 25 minutes before a ${focus} quiz. What is the best use of the time?`,
      [
        'Learn a brand-new topic',
        'Attempt one timed question and check the mark scheme',
        'Reread all your notes',
        'Organise your folder',
      ],
      1,
      'One timed question wakes up the exam skill and shows you what to fix. Starting a new topic this late usually adds anxiety, not marks.',
      'Time management',
    ),
  ]
}

export function buildDemoQuiz(
  input: CreateQuizInput,
  document: DocumentSummary | null,
): QuizRecord {
  const label = input.topic?.trim() || document?.filename || 'Exam preparation'
  // Questions read better with a generic phrase when the "topic" is a filename.
  const questionFocus = input.topic?.trim() || 'your study material'

  const topics: QuizTopic[] = [
    {
      name: label,
      summary: `Recall the main ideas in ${label} and explain them without notes.`,
      priority: 'high',
      sourcePages: [],
    },
    {
      name: 'Active recall',
      summary: 'Practise retrieving ideas from memory before checking the answer.',
      priority: 'high',
      sourcePages: [],
    },
    {
      name: 'Exam technique',
      summary: 'Use mark schemes and timing to turn knowledge into marks.',
      priority: 'medium',
      sourcePages: [],
    },
    {
      name: 'Time management',
      summary: 'Plan short, focused sessions and leave time to fix mistakes.',
      priority: 'low',
      sourcePages: [],
    },
  ]

  const revisionPlan: RevisionSession[] = [
    {
      day: 1,
      title: 'Map what you know',
      focus: 'Turn the material into a short topic list and rate your confidence.',
      tasks: [
        `List the main ideas in ${label}`,
        'Mark each one red, amber or green',
        'Choose the two weakest topics for tomorrow',
      ],
      minutes: 25,
    },
    {
      day: 2,
      title: 'Rebuild the weak topics',
      focus: 'Use active recall instead of rereading.',
      tasks: [
        'Write what you remember, then check the notes',
        'Work one example without looking at the solution',
        'Note the exact step you missed',
      ],
      minutes: 35,
    },
    {
      day: 3,
      title: 'Timed practice',
      focus: 'Practise under exam conditions and mark the result honestly.',
      tasks: [
        'Do one timed section',
        'Mark it with the scheme',
        'List every lost mark and why it was lost',
      ],
      minutes: 40,
    },
    {
      day: 4,
      title: 'Fix and finish',
      focus: 'Only revisit what the practice exposed.',
      tasks: [
        'Redo the questions you lost marks on',
        'Write a one-page formula and mistake sheet',
        'Explain the two weakest topics aloud',
      ],
      minutes: 30,
    },
  ]

  const questions = buildQuestionBank(questionFocus).slice(0, input.questionCount)

  return {
    id: newId(),
    title: `${label} — revision quiz`,
    subject: input.subject,
    topic: label,
    difficulty: input.difficulty,
    documentId: input.documentId ?? null,
    sourceFilename: document?.filename ?? null,
    topics,
    revisionPlan,
    questions,
    createdAt: new Date().toISOString(),
  }
}
