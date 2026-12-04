# Module 4 learner workflow

Run `npm ci` and `npm run dev` from `frontend`. Open `/dashboard`, select **Course enrollment**, and enroll in **Spring Boot REST APIs**. Select the **Assessments** tab to take **REST API Fundamentals**. The quiz requires one answer per question and shows the score after submission. Reload the page to see the saved result.

## Linking an assessment from Lessons

The owner of the Lessons UI can render an assessment after its module's lesson items. Use the same course and module IDs when building that list and when assigning an assessment. The demo uses course ID `8` and module ID `rest-fundamentals`.

```tsx
import { Link } from 'react-router';
import { assessmentPath, assessmentsForModule } from '../features/module4/assessment';

// In the module component, using the assessment data supplied by the caller.
{assessmentsForModule(assessments, course.id, module.id).map((assessment) => (
  <Link key={assessment.id} to={assessmentPath(assessment.id)}>
    {assessment.title}
  </Link>
))}
```

If the existing Lesson List is used for assessments, pass `assessmentPath(assessment.id)` as its `lessonRoute` and have its View control use a router link. The route handles enrollment checks and shows an existing score when the assessment was already submitted. Keep module ID types consistent between components.

## Spring Boot integration

The branch currently provides auth endpoints. The demo stores learner state in this browser and supports one recorded result per assessment. `VITE_USE_MOCK=false` reports that these APIs are unavailable. Keep browser storage and the demo answer key confined to demo mode.

Replace the implementations in `src/features/module4/module4Service.ts` once the backend provides course enrollments, assessment questions, existing results, and attempt submission. Keep the learner-facing question type free of correct-answer metadata. The backend should derive the learner ID from the authenticated session, enforce enrollment and role permissions, grade the selected option IDs, and return earned and total points. The HLD/LLD specifies `POST /api/v1/assessments/{id}/attempts` for submission.

| React data | SQL mapping |
| --- | --- |
| Course ID | `classes.class_id` |
| Enrollment | `student_classes` using the class and authenticated student IDs |
| Assessment ID and title | `assessments.assessment_id` and `assessments.name` |
| Earned and total points | `grades.point_grade` and `grades.point_total` |
| Question IDs, choices, answer keys, module assignment | Requires the team's question store and module data contract. The supplied SQL documents a proposed MongoDB question collection. |

The current SQL primary key on `grades` stores one result per student and assessment. A backend that supports multiple attempts will need separate attempt records. Trainer authoring and the question-bank UI are outside this learner workflow.
