import { courses } from '../../data/courses';
import type {
  ClassSyllabus,
  SyllabusAssignment,
  SyllabusLesson,
} from './classSyllabus';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

/** Lesson phases cycled to give a generated syllabus a little texture. */
const LESSON_PHASES = [
  'Orientation & Setup',
  'Core Concepts',
  'Hands-On Practice',
  'Deep Dive',
  'Patterns & Pitfalls',
  'Case Study',
  'Review & Q&A',
  'Capstone Prep',
];

/** The assignment arc every class follows (points + due offsets vary by step). */
const ASSIGNMENT_BLUEPRINT: ReadonlyArray<Omit<SyllabusAssignment, 'id'>> = [
  { title: 'Knowledge Check Quiz', type: 'Quiz', points: 20, dueOffsetDays: 7 },
  { title: 'Guided Lab', type: 'Lab', points: 30, dueOffsetDays: 21 },
  { title: 'Midpoint Project', type: 'Project', points: 50, dueOffsetDays: 42 },
  { title: 'Reflection Essay', type: 'Essay', points: 25, dueOffsetDays: 56 },
  { title: 'Final Capstone', type: 'Project', points: 100, dueOffsetDays: 80 },
];

const MAX_LESSONS_SHOWN = 10;

/** Builds a deterministic mock syllabus from a class's catalog data. */
function buildMockSyllabus(classId: number): ClassSyllabus | null {
  const course = courses.find((c) => c.id === classId);
  if (!course) return null;

  const shown = Math.min(course.lessons, MAX_LESSONS_SHOWN);
  const lessons: SyllabusLesson[] = Array.from({ length: shown }, (_, i) => ({
    id: i + 1,
    title: `Lesson ${i + 1} · ${LESSON_PHASES[i % LESSON_PHASES.length]}`,
    durationMinutes: 20 + ((i * 10) % 40),
  }));

  const assignments: SyllabusAssignment[] = ASSIGNMENT_BLUEPRINT.map((a, i) => ({
    id: i + 1,
    ...a,
  }));

  const totalPoints = assignments.reduce((sum, a) => sum + a.points, 0);

  return {
    class_id: classId,
    lessonCount: course.lessons,
    totalPoints,
    lessons,
    assignments,
  };
}

/**
 * Loads a class's syllabus. Mock by default; set VITE_USE_MOCK=false to call the
 * backend. Resolves to null when the class id is unknown (drives a not-found view).
 */
export async function getClassSyllabus(classId: number): Promise<ClassSyllabus | null> {
  if (USE_MOCK) return Promise.resolve(buildMockSyllabus(classId));

  const res = await fetch(`/api/classes/${classId}/syllabus`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to load syllabus (${res.status})`);
  return (await res.json()) as ClassSyllabus;
}
