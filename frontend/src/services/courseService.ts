import { courseAPIService } from '../api/CourseAPIService';
import type { Course } from '../types';

export async function getCourses(): Promise<Course[]> {
  return normalizeCourses(await courseAPIService.getEnrolledCourses());
}

export async function getTeachingCourses(): Promise<Course[]> {
  return normalizeCourses(await courseAPIService.getTeachingCourses());
}

export async function getCourseCatalog(): Promise<Course[]> {
  return normalizeCourses(await courseAPIService.getCourseCatalog());
}

function normalizeCourses(courses: Awaited<ReturnType<typeof courseAPIService.getCourseCatalog>>): Course[] {
  return courses.map((course) => ({
    ...course,
    description: course.description ?? undefined,
    startDate: new Date(`${course.startDate}T00:00:00`),
    endDate: new Date(`${course.endDate}T00:00:00`),
  }));
}
