import { getCourses } from '../../services/courseService';
import type { Answers, AssessmentResult } from './assessment';

const enabled = import.meta.env.VITE_USE_MOCK !== 'false';
const storageKey = 'revature-lms.module4.demo.v1';

interface Progress {
  courseIds: number[];
  results: Record<number, AssessmentResult>;
}

function readProgress(): Progress {
  if (!enabled) throw new Error('The enrollment and assessment APIs are unavailable.');
  const saved = localStorage.getItem(storageKey);
  return saved ? JSON.parse(saved) as Progress : { courseIds: [], results: {} };
}

function saveProgress(progress: Progress) {
  localStorage.setItem(storageKey, JSON.stringify(progress));
}

export async function loadModule4() {
  const progress = readProgress();
  const [courses, { demoAssessments }] = await Promise.all([
    getCourses(),
    import('./demoQuestions'),
  ]);
  return { courses, assessments: demoAssessments, ...progress };
}

export async function enroll(courseId: number) {
  if (!enabled) throw new Error('The enrollment API is unavailable.');
  const courses = await getCourses();
  if (!courses.some((course) => course.id === courseId && course.isActive)) {
    throw new Error('This course is closed for enrollment.');
  }
  const progress = readProgress();
  if (!progress.courseIds.includes(courseId)) {
    saveProgress({ ...progress, courseIds: [...progress.courseIds, courseId] });
  }
}

export async function submitAssessment(assessmentId: number, answers: Answers) {
  const { demoAssessments, demoAnswerKeys } = await import('./demoQuestions');
  const progress = readProgress();
  const assessment = demoAssessments.find((item) => item.id === assessmentId);
  if (!assessment || !progress.courseIds.includes(assessment.courseId)) {
    throw new Error('Enroll in the course before submitting an assessment.');
  }
  if (progress.results[assessmentId]) return progress.results[assessmentId];

  if (assessment.questions.some((question) =>
    !question.options.some((option) => option.id === answers[question.id]),
  )) {
    throw new Error('Select one answer for every question.');
  }

  const key = demoAnswerKeys[assessmentId];
  const result = {
    earnedPoints: assessment.questions.filter((question) => answers[question.id] === key[question.id]).length,
    totalPoints: assessment.questions.length,
  };
  saveProgress({ ...progress, results: { ...progress.results, [assessmentId]: result } });
  return result;
}
