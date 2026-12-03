import LessonList from '../components/LessonList/LessonList';
import type { LessonListItem } from '../components/LessonList/LessonList';

const sampleLessons = [
  {
    id: 1,
    name: 'Java Collections Quiz',
    dueDate: '2026-12-08',
    totalPoints: 20,
    classStatus: true,
    isCompleted: false,
    feedback: 'Review the differences between a Set and a Map before submitting.',
  },
  {
    id: 2,
    name: 'Advanced SQL Joins',
    dueDate: '2026-12-11',
    totalPoints: 25,
    classStatus: true,
    isCompleted: false,
  },
  {
    id: 3,
    name: 'API Design Assignment',
    dueDate: '2026-12-18',
    totalPoints: null,
    classStatus: true,
    isCompleted: false,
  },
  {
    id: 4,
    name: 'ER Diagram Exercise',
    dueDate: '2026-11-28',
    totalPoints: 30,
    earnedPoints: 27,
    classStatus: true,
    isCompleted: true,
    feedback: 'Good relationships overall. Revisit the optionality on the enrollment relationship.',
  },
  {
    id: 5,
    name: 'Git Branching Quiz',
    dueDate: '2026-11-22',
    totalPoints: 15,
    earnedPoints: 15,
    classStatus: true,
    isCompleted: true,
  },
  {
    id: 6,
    name: 'HTML Foundations',
    dueDate: '2026-10-15',
    totalPoints: 20,
    earnedPoints: 18,
    classStatus: false,
    isCompleted: true,
    feedback: 'Nice work. Remember to use semantic elements where appropriate.',
  },
  {
    id: 7,
    name: 'Course Orientation',
    dueDate: '2026-10-03',
    totalPoints: 10,
    earnedPoints: 10,
    classStatus: false,
    isCompleted: true,
  },
] satisfies LessonListItem[];

export default function LessonListPage() {
  return (
    <main style={{ minHeight: '100vh', padding: '32px 24px', background: '#f4f4f8' }}>
      <LessonList items={sampleLessons} />
    </main>
  );
}
