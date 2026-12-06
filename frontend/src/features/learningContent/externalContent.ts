/** @file Adapts assessment references without changing the teammate's editor or grades. */
import { assessmentPath } from "../module4/assessment";
import type { ExternalModuleItem } from "./learningContent";

/** Add assignment references here when that feature provides its title/route loader. */
export async function getExternalModuleItems(): Promise<ExternalModuleItem[]> {
  const { demoAssessments } = await import("../module4/demoQuestions");
  return demoAssessments.map((assessment) => ({
    courseId: assessment.courseId,
    moduleId: assessment.moduleId,
    reference: { kind: "assessment", assessmentId: assessment.id },
    title: assessment.title,
    href: assessmentPath(assessment.id),
  }));
}
