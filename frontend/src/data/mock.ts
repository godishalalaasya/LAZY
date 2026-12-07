import {
  BookOpen,
  BookOpenCheck,
  Flame,
  GraduationCap,
  PencilLine,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import type { LearningMode, LessonSummary } from '../types/lesson'

export interface LearningModeInfo {
  id: LearningMode
  name: string
  tagline: string
  description: string
  bullets: string[]
  icon: LucideIcon
}

export const learningModes: LearningModeInfo[] = [
  {
    id: 'topic',
    name: 'Topic',
    tagline: 'Build foundations',
    description:
      'Start with the basics and build up, with a quick check-in after every small idea.',
    bullets: ['Prerequisite check', 'Guided steps', 'Checkpoint questions'],
    icon: BookOpenCheck,
  },
  {
    id: 'homework',
    name: 'Homework',
    tagline: 'Get unstuck',
    description:
      'Bring the problem. You try first, and the tutor nudges you forward without spoiling the answer.',
    bullets: ['Attempt-first coaching', 'Progressive hints', 'No spoilers'],
    icon: PencilLine,
  },
  {
    id: 'exam',
    name: 'Exam Prep',
    tagline: 'Ace the test',
    description:
      'Turn your syllabus into a revision plan, practice quizzes and a clear view of what needs work.',
    bullets: ['Syllabus topics', 'Practice quizzes', 'Mastery tracking'],
    icon: GraduationCap,
  },
]

export const modeNames: Record<LearningMode, string> = {
  topic: 'Topic',
  homework: 'Homework',
  exam: 'Exam Prep',
}

export interface DashboardStat {
  label: string
  value: string
  hint: string
  icon: LucideIcon
  tone: 'emerald' | 'amber' | 'violet' | 'sky'
}

export const dashboardStats: DashboardStat[] = [
  {
    label: 'Lessons in progress',
    value: '3',
    hint: 'Two active this week',
    icon: BookOpen,
    tone: 'emerald',
  },
  {
    label: 'Topics mastered',
    value: '12',
    hint: '+4 this month',
    icon: Trophy,
    tone: 'amber',
  },
  {
    label: 'Study streak',
    value: '4 days',
    hint: 'Personal best: 9 days',
    icon: Flame,
    tone: 'violet',
  },
  {
    label: 'Quiz average',
    value: '86%',
    hint: 'Across 8 quizzes',
    icon: Target,
    tone: 'sky',
  },
]

export const recentLessons: LessonSummary[] = [
  {
    id: 'double-integration',
    title: 'Double Integration',
    subject: 'Mathematics',
    mode: 'topic',
    progress: 40,
    step: 2,
    totalSteps: 5,
    lastOpened: '2 hours ago',
  },
  {
    id: 'photosynthesis',
    title: 'Photosynthesis',
    subject: 'Biology',
    mode: 'exam',
    progress: 75,
    step: 6,
    totalSteps: 8,
    lastOpened: 'Yesterday',
  },
  {
    id: 'quadratic-equations',
    title: 'Quadratic Equations',
    subject: 'Mathematics',
    mode: 'homework',
    progress: 20,
    step: 1,
    totalSteps: 4,
    lastOpened: '3 days ago',
  },
  {
    id: 'newtons-laws',
    title: "Newton's Laws",
    subject: 'Physics',
    mode: 'topic',
    progress: 60,
    step: 3,
    totalSteps: 5,
    lastOpened: 'Last week',
  },
]

export interface WeeklyActivity {
  day: string
  minutes: number
}

export const weeklyActivity: WeeklyActivity[] = [
  { day: 'Mon', minutes: 25 },
  { day: 'Tue', minutes: 40 },
  { day: 'Wed', minutes: 30 },
  { day: 'Thu', minutes: 55 },
  { day: 'Fri', minutes: 70 },
  { day: 'Sat', minutes: 45 },
  { day: 'Sun', minutes: 60 },
]

export interface TopicMastery {
  topic: string
  subject: string
  level: number
}

export const topicMastery: TopicMastery[] = [
  { topic: 'Integration', subject: 'Mathematics', level: 72 },
  { topic: 'Cell biology', subject: 'Biology', level: 64 },
  { topic: 'Trigonometry', subject: 'Mathematics', level: 48 },
  { topic: 'Mechanics', subject: 'Physics', level: 35 },
]
