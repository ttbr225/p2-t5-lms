/**
 * @file Defines the lesson data shared by the lesson page and its components.
 * This describes the frontend's data shape; it does not create a database.
 */

import type { LessonCodeLanguage } from "./LessonCodeLanguage";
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
    /** Defaults to Java when omitted. */
    language?: LessonCodeLanguage;
  };
  practiceActivity?: string;
  practiceSolution?: string;
  /** Language of the practice solution; defaults to Java. */
  practiceSolutionLanguage?: LessonCodeLanguage;
  practiceQuestions?: LessonPracticeQuestion[];
};
