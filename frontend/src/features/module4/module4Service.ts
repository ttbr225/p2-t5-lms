import axios from 'axios';
import api from '../../api/axios';
import { getCourseCatalog } from '../../services/courseService';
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

export async function module4Request<T>(path: string, body?: object): Promise<T> {
  try {
    const response = body === undefined
      ? await api.get<T>(path)
      : await api.post<T>(path, body);
    return response.data;
  } catch (failure) {
    if (!axios.isAxiosError(failure)) throw failure;

    const status = failure.response?.status;
    if (status === 401) {
      throw new Module4SignInRequired('Your session has expired. Sign in again.', { cause: failure });
    }
    if (status === 403 && path === 'v1/module4/progress') {
      throw new Error('Sign in with a student account to view enrollment and assessments.', { cause: failure });
    }
    if (status === 403 && path.startsWith('v1/module4/teacher')) {
      throw new Error('Sign in with a teacher account to manage assignments.', { cause: failure });
    }
    if (status === 403) {
      throw new Error('This action is unavailable for your account or outside the assessment window.', { cause: failure });
    }
    if (status === 409) {
      throw new Error('The request conflicts with the current assignment or attempt limit. Refresh and try again.', { cause: failure });
    }
    throw new Error(`The request failed${status ? ` (${status})` : ''}.`, { cause: failure });
  }
}

export async function loadModule4() {
  if (!useMock) {
    const progressResponse = await module4Request<Progress & {
      assessments: Assessment[];
    }>('v1/module4/progress');
    const { assessments, ...progress } = progressResponse;
    return { courses: await getCourseCatalog(), assessments, ...progress };
  }
  const progress = readProgress();
  const [courses, { demoAssessments }] = await Promise.all([
    getCourseCatalog(),
    import('./demoQuestions'),
  ]);
  return { courses, assessments: demoAssessments, ...progress };
}

export async function enroll(courseId: number) {
  if (!useMock) {
    await module4Request<void>(`v1/module4/enrollments/${courseId}`, {});
    return;
  }
  const courses = await getCourseCatalog();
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
    return module4Request<AssessmentResult>(`v1/assessments/${assessmentId}/attempts`, { answers, attemptId });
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