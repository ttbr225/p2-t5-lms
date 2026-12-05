import { getCourses } from '../../services/courseService';
import { module4Authorization } from './module4Credentials';
import type { Answers, Assessment, AssessmentResult } from './assessment';

const useMock = import.meta.env.VITE_USE_MOCK !== 'false';
const storageKey = 'revature-lms.module4.demo.v1';

interface Progress {
  courseIds: number[];
  results: Record<number, AssessmentResult>;
}

function readProgress(): Progress {
  const saved = localStorage.getItem(storageKey);
  return saved ? JSON.parse(saved) as Progress : { courseIds: [], results: {} };
}

function saveProgress(progress: Progress) {
  localStorage.setItem(storageKey, JSON.stringify(progress));
}

export class Module4SignInRequired extends Error {}

async function request(path: string, body?: object) {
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
  if (response.status === 403) throw new Error('This action requires an eligible student account and enrollment where applicable.');
  if (!response.ok) throw new Error(`The request failed (${response.status}).`);
  return response;
}

export async function loadModule4() {
  if (!useMock) {
    const response = await request('/api/v1/module4/progress');
    const { assessments, courseIds, results } = await response.json() as Progress & {
      assessments: Assessment[];
    };
    return { courses: await getCourses(), assessments, courseIds, results };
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
    await request(`/api/v1/module4/enrollments/${courseId}`, {});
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

export async function submitAssessment(assessmentId: number, answers: Answers): Promise<AssessmentResult> {
  if (!useMock) {
    const response = await request(`/api/v1/assessments/${assessmentId}/attempts`, { answers });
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
