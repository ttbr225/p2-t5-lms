import { getCourses } from '../../services/courseService';
import type { Course, CourseCategory } from '../../types';
import { seedCurricula } from './curriculumData';
import type { Curriculum, CurriculumLevel } from './curriculum';

/**
 * Loads/creates curricula. Uses mock data + localStorage by default (demo mode,
 * same trick as features/module4); set VITE_USE_MOCK=false to call the backend.
 * Mirrors services/courseService.ts and features/module4/module4Service.ts.
 */
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const storageKey = 'revature-lms.curriculum.demo.v1';

// Card gradients cycled through for newly-created curricula.
const createdThemes: [string, string][] = [
  ['#a5b4fc', '#4f46e5'],
  ['#fcd34d', '#d97706'],
  ['#5eead4', '#0d9488'],
  ['#f9a8d4', '#db2777'],
];

function readCreated(): Curriculum[] {
  const saved = localStorage.getItem(storageKey);
  return saved ? (JSON.parse(saved) as Curriculum[]) : [];
}

function saveCreated(items: Curriculum[]) {
  localStorage.setItem(storageKey, JSON.stringify(items));
}

/** All curricula: seed programs plus any created in this browser (demo persistence). */
export async function getCurricula(): Promise<Curriculum[]> {
  if (!USE_MOCK) {
    const res = await fetch('/api/curricula');
    if (!res.ok) throw new Error(`Failed to load curricula (${res.status})`);
    return res.json() as Promise<Curriculum[]>;
  }
  return [...seedCurricula, ...readCreated()];
}

export async function getCurriculum(id: number): Promise<Curriculum | undefined> {
  const all = await getCurricula();
  return all.find((curriculum) => curriculum.id === id);
}

/** Resolves a curriculum's course IDs into full Course objects, preserving order. */
export async function getCurriculumCourses(curriculum: Curriculum): Promise<Course[]> {
  const courses = await getCourses();
  return curriculum.courseIds
    .map((id) => courses.find((course) => course.id === id))
    .filter((course): course is Course => course !== undefined);
}

export interface NewCurriculum {
  title: string;
  description: string;
  category: CourseCategory;
  level: CurriculumLevel;
  courseIds: number[];
}

export async function createCurriculum(input: NewCurriculum): Promise<Curriculum> {
  if (!USE_MOCK) {
    const res = await fetch('/api/curricula', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(`Failed to create curriculum (${res.status})`);
    return res.json() as Promise<Curriculum>;
  }

  const created = readCreated();
  const all = [...seedCurricula, ...created];
  const nextId = Math.max(0, ...all.map((curriculum) => curriculum.id)) + 1;
  const curriculum: Curriculum = {
    id: nextId,
    theme: createdThemes[nextId % createdThemes.length],
    ...input,
  };
  saveCreated([...created, curriculum]);
  return curriculum;
}
