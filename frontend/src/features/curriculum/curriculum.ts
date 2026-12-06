import type { CourseCategory } from '../../types';

/**
 * Curriculum module (Module 2).
 *
 * A Curriculum is a structured *program* / learning path: an ordered bundle of
 * existing courses (see data/courses.ts) that together prepare a learner for a
 * role or goal. The module owns the shape, the demo data, and the routes below;
 * the service layer (curriculumService.ts) loads/creates them and resolves the
 * course IDs into full Course objects.
 */

export type CurriculumLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Curriculum {
  id: number;
  title: string;
  description: string;
  category: CourseCategory;
  level: CurriculumLevel;
  /** Ordered course IDs that make up this program (references data/courses.ts). */
  courseIds: number[];
  /** Two colors used to paint the card gradient, matching Course.theme. */
  theme: [string, string];
}

// Route helpers — keeps path strings in one place (mirrors features/module4/assessment.ts).
export const curriculumPath = '/dashboard/course-paths';
export const curriculumCreatePath = `${curriculumPath}/new`;
export const curriculumDetailPath = (id: number | string) => `${curriculumPath}/${id}`;
