import { getCourses } from '../../services/courseService';
import { module4Authorization } from './module4Credentials';
import type { Answers, Assessment, AssessmentAttempt, AssessmentResult } from './assessment';

const useMock = import.meta.env.VITE_USE_MOCK !== 'false';
const storageKey = 'revature-lms.module4.demo.v1';

interface Progress {
  courseIds: number[];
  results: Record<number, AssessmentResult>;
  attempts?: Record<number, AssessmentAttempt[]>;
  courseAttemptsUsed?: Record<number, number>;
  courseAttemptLimit?: number | null;
}

function readProgress(): Progress {
  const saved = localStorage.getItem(storageKey);
  return saved ? JSON.parse(saved) as Progress : { courseIds: [], results: {} };
}

function saveProgress(progress: Progress) {
  localStorage.setItem(storageKey, JSON.stringify(progress));
}

export class Module4SignInRequired extends Error {}

export async function module4Request(path: string, body?: object) {
  const authorization = module4Authorization();
  if (!authorization) throw new Module4SignInRequired('Sign in to open enrollment and assessments.');
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined
      ? { Authorization: authorization }
      : { Authorization: authorization, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (response.status === 401) throw new Module4SignInRequired('Check your email and password.');
  if (response.status === 403 && body === undefined && path.startsWith('/api/v1/module4/teacher')) {
    throw new Module4SignInRequired('Sign in with the teacher account assigned to your courses.');
  }
  if (response.status === 403 && path === '/api/v1/module4/progress') {
    throw new Module4SignInRequired('Sign in with a student account.');
  }
  if (response.status === 403) throw new Error('This action is unavailable for your account or outside the assessment window.');
  if (response.status === 409) throw new Error('The request conflicts with the current assignment or attempt limit. Refresh and try again.');
  if (!response.ok) throw new Error(`The request failed (${response.status}).`);
  return response;
}

export async function loadModule4() {
  if (!useMock) {
    const response = await module4Request('/api/v1/module4/progress');
    const { assessments, ...progress } = await response.json() as Progress & {
      assessments: Assessment[];
    };
    return { courses: await getCourses(), assessments, ...progress };
  }
  const progress = readProgress();
  const [courses, { demoAssessments }] = await Promise.all([
    getCourses(),
    import('./demoQuestions'),
  ]);
  return { courses, assessments: demoAssessments, ...progress };
}

export async function enroll(courseId: number) {
  if (!useMock) {
    await module4Request(`/api/v1/module4/enrollments/${courseId}`, {});
    return;
  }
  const courses = await getCourses();
  if (!courses.some((course) => course.id === courseId && course.isActive)) {
    throw new Error('This course is closed for enrollment.');
  }
  const progress = readProgress();
  if (!progress.courseIds.includes(courseId)) {
    saveProgress({ ...progress, courseIds: [...progress.courseIds, courseId] });
  }
}

export async function submitAssessment(assessmentId: number, answers: Answers, attemptId: string): Promise<AssessmentResult> {
  if (!useMock) {
    const response = await module4Request(`/api/v1/assessments/${assessmentId}/attempts`, { answers, attemptId });
    return response.json() as Promise<AssessmentResult>;
  }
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
