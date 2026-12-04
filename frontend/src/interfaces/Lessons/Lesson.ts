/**
 * @file Defines the lesson data shared by the lesson page and its components.
 * This describes the frontend's data shape; it does not create a database.
 */

import type { LessonPracticeQuestion } from './LessonPracticeQuestion';

/** Required lesson content and optional learning material. */
export type Lesson = {
  name: string;
  learningObjectives: string[];
  description: string;
  videoUrl?: string;
  realWorldExample?: string;
  implementation?: {
    description: string;
    code: string;
  };
  practiceActivity?: string;
  practiceSolution?: string;
  practiceQuestions?: LessonPracticeQuestion[];
};
