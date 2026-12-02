import type { Course } from '../types';

/**
 * Creates a local date without the month-off-by-one trap of `new Date(y, m, d)`
 * (where January is 0). Usage: d(2026, 1, 12) → Jan 12, 2026.
 */
const d = (year: number, month: number, day: number) => new Date(year, month - 1, day);

// Mock data. Swap for a fetch to your backend (see services/courseService.ts).
export const courses: Course[] = [
  { id: 1, title: 'Introduction to UI/UX Design', category: 'Design', instructor: 'Amy Kerr', lessons: 24, durationHours: 12, isActive: true, startDate: d(2026, 10, 5), endDate: d(2026, 12, 18), theme: ['#c4b5fd', '#7c3aed'] },
  { id: 2, title: 'Full Stack JavaScript Development', category: 'Development', instructor: 'David Smith', lessons: 42, durationHours: 30, isActive: true, startDate: d(2026, 9, 14), endDate: d(2027, 1, 22), theme: ['#93c5fd', '#2563eb'] },
  { id: 3, title: 'Data Science & Machine Learning', category: 'Data Science', instructor: 'Esther Taylor', lessons: 36, durationHours: 26, isActive: true, startDate: d(2026, 11, 2), endDate: d(2027, 2, 26), theme: ['#6ee7b7', '#059669'] },
  { id: 4, title: 'Cloud Architecture Fundamentals', category: 'Cloud', instructor: 'Kevin Park', lessons: 28, durationHours: 18, isActive: false, startDate: d(2026, 3, 2), endDate: d(2026, 5, 29), theme: ['#7dd3fc', '#0284c7'] },
  { id: 5, title: 'Product Management Mastery', category: 'Business', instructor: 'John Wise', lessons: 20, durationHours: 14, isActive: true, startDate: d(2027, 1, 11), endDate: d(2027, 3, 19), theme: ['#fcd34d', '#d97706'] },
  { id: 6, title: 'Basics of Digital Marketing Strategy', category: 'Marketing', instructor: 'Nell Doyle', lessons: 18, durationHours: 9, isActive: false, startDate: d(2026, 6, 1), endDate: d(2026, 7, 24), theme: ['#f9a8d4', '#db2777'] },
  { id: 7, title: 'Advanced Cybersecurity Essentials', category: 'Security', instructor: 'Fran Grant', lessons: 32, durationHours: 22, isActive: true, startDate: d(2026, 10, 19), endDate: d(2027, 1, 29), theme: ['#fca5a5', '#dc2626'] },
  { id: 8, title: 'Spring Boot REST APIs', category: 'Development', instructor: 'Ryan Chan', lessons: 30, durationHours: 20, isActive: true, startDate: d(2026, 11, 9), endDate: d(2027, 1, 15), theme: ['#86efac', '#16a34a'] },
  { id: 9, title: 'React with TypeScript', category: 'Development', instructor: 'Mia Lopez', lessons: 26, durationHours: 16, isActive: true, startDate: d(2027, 1, 18), endDate: d(2027, 3, 12), theme: ['#a5b4fc', '#4f46e5'] },
  { id: 10, title: 'SQL for Analysts', category: 'Data Science', instructor: 'Omar Haddad', lessons: 15, durationHours: 8, isActive: false, startDate: d(2026, 8, 3), endDate: d(2026, 9, 11), theme: ['#5eead4', '#0d9488'] },
  { id: 11, title: 'AWS Certified Cloud Practitioner Prep', category: 'Cloud', instructor: 'Kevin Park', lessons: 40, durationHours: 24, isActive: true, startDate: d(2026, 9, 28), endDate: d(2026, 12, 11), theme: ['#fdba74', '#ea580c'] },
  { id: 12, title: 'Design Systems in Figma', category: 'Design', instructor: 'Amy Kerr', lessons: 19, durationHours: 10, isActive: true, startDate: d(2027, 2, 1), endDate: d(2027, 3, 26), theme: ['#d8b4fe', '#9333ea'] },
  { id: 13, title: 'Growth Marketing Analytics', category: 'Marketing', instructor: 'Nell Doyle', lessons: 22, durationHours: 13, isActive: false, startDate: d(2026, 4, 6), endDate: d(2026, 6, 12), theme: ['#fda4af', '#e11d48'] },
  { id: 14, title: 'Agile Leadership', category: 'Business', instructor: 'John Wise', lessons: 12, durationHours: 6, isActive: true, startDate: d(2026, 11, 16), endDate: d(2026, 12, 21), theme: ['#fde68a', '#ca8a04'] },
];