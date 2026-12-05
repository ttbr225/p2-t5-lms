/** @file Defines named course folders and references to their ordered content. */

/** Content stays in its owning feature; this list stores only IDs and order. */
export type CourseModuleItem =
  | { kind: "lesson"; lessonId: string }
  | { kind: "assessment"; assessmentId: number }
  | { kind: "assignment"; assignmentId: string | number };

/**
 * A named module inside one course, without a description or lesson-style body.
 * New modules may be empty. Deletion is allowed only when items.length is zero.
 * The items array is the display order, including future assessments/assignments.
 */
export type CourseModule = {
  id: number;
  courseId: number;
  name: string;
  /** Zero-based module position within the course. */
  position: number;
  items: CourseModuleItem[];
};
