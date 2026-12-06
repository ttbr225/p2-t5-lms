import { courses as mockCourses } from '../data/courses';
import type { Course } from '../types';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

/**
 * Loads courses. Uses mock data by default; set VITE_USE_MOCK=false in .env
 * to call a backend endpoint (proxied to Spring Boot in vite.config.ts).
 */
export async function getCourses(): Promise<Course[]> {
  if (USE_MOCK) return Promise.resolve(mockCourses);

  const res = await fetch('/api/courses');
  if (!res.ok) throw new Error(`Failed to load courses (${res.status})`);
  const courses = await res.json() as Array<Omit<Course, 'startDate' | 'endDate'> & {
    startDate: string;
    endDate: string;
  }>;
  return courses.map((course) => ({
    ...course,
    description: course.description ?? undefined,
    startDate: new Date(`${course.startDate}T00:00:00`),
    endDate: new Date(`${course.endDate}T00:00:00`),
  }));
}
