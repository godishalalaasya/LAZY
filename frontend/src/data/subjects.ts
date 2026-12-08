import type { Difficulty } from '../types/lesson'

/**
 * Subject and difficulty options shared by the lesson form and Exam Prep.
 *
 * Keeping them in one place means the two screens offer the same choices and
 * suggestions as the app grows.
 */

export const subjectTopics: Record<string, string[]> = {
  Mathematics: ['Double Integration', 'Quadratic Equations', 'Trigonometry'],
  Physics: ["Newton's Laws", 'Projectile Motion', 'Electric Circuits'],
  Biology: ['Photosynthesis', 'Cell Division', 'The Immune System'],
  Chemistry: ['Chemical Bonding', 'Acids and Bases', 'Organic Reactions'],
  English: ['Essay Structure', 'Poetry Analysis', 'Macbeth'],
  'Computer Science': ['Recursion', 'Big-O Notation', 'React State'],
}

export const subjects = Object.keys(subjectTopics)

export const difficultyOptions: {
  value: Difficulty
  label: string
  description: string
}[] = [
  {
    value: 'beginner',
    label: 'Beginner',
    description: 'Start from the basics',
  },
  {
    value: 'intermediate',
    label: 'Intermediate',
    description: 'Some prior knowledge',
  },
  {
    value: 'advanced',
    label: 'Advanced',
    description: 'Exam-level depth',
  },
]
