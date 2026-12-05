export interface Question {
  id: string;
  prompt: string;
  options: { id: string; label: string }[];
}

export interface Assessment {
  id: number;
  courseId: number;
  moduleId: string | number;
  title: string;
  description: string;
  questions: Question[];
  startAt?: string | null;
  dueAt?: string | null;
}

export type Answers = Record<string, string>;

export interface AssessmentResult {
  earnedPoints: number;
  totalPoints: number;
}

export const assessmentsPath = '/dashboard/assessments';
export const assessmentPath = (id: number) => `${assessmentsPath}/${id}`;

export function assessmentsForModule(
  assessments: Assessment[],
  courseId: number,
  moduleId: Assessment['moduleId'],
) {
  return assessments.filter((item) => item.courseId === courseId && item.moduleId === moduleId);
}

export interface AssessmentAttempt extends AssessmentResult {
  assessmentId: number;
  attemptId: string;
  submittedAt: string | null;
  feedback: string;
}

export function formatAssessmentScore(score: AssessmentResult) {
  const percentage = score.totalPoints ? score.earnedPoints / score.totalPoints : 0;
  return `${score.earnedPoints}/${score.totalPoints} (${new Intl.NumberFormat(undefined, {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(percentage)})`;
}

export function assessmentWindow(assessment: Assessment, now: number) {
  if (assessment.startAt && now < Date.parse(assessment.startAt)) return 'Not yet open';
  if (assessment.dueAt && now > Date.parse(assessment.dueAt)) return 'Closed';
  return null;
}
