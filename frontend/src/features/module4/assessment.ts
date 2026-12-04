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
