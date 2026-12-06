/**
 * Class Syllabus (per-class view) — part of Module 2 (Course Paths / Curriculum).
 *
 * The team treats "class" and "course" interchangeably, so a class is identified
 * by `class_id` (backend naming), whose value is the same as the catalog course's
 * id. A syllabus is the ordered lessons + assignments for that class, shown
 * alongside the class's student reviews (components/Reviews/ReviewGrid).
 */

export interface SyllabusLesson {
  id: number;
  title: string;
  durationMinutes: number;
}

export type AssignmentType = 'Quiz' | 'Lab' | 'Project' | 'Essay';

export interface SyllabusAssignment {
  id: number;
  title: string;
  type: AssignmentType;
  points: number;
  /** Due this many days after the class start date. */
  dueOffsetDays: number;
}

export interface ClassSyllabus {
  /** Backend naming; equals the catalog course id (class ≡ course). */
  class_id: number;
  /** Total lessons in the class (the list may show only the first several). */
  lessonCount: number;
  totalPoints: number;
  lessons: SyllabusLesson[];
  assignments: SyllabusAssignment[];
}

// Route helpers — one place for the path strings (mirrors curriculum.ts).
export const classesPath = '/dashboard/classes';
export const classSyllabusPath = (classId: number | string) => `${classesPath}/${classId}`;
