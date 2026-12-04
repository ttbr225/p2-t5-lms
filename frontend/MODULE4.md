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

Mock mode stores learner state in the browser. Backend mode uses Spring Boot for all learner data and scoring.

| React data | SQL mapping |
| --- | --- |
| Course ID | `classes.class_id` |
| Enrollment | `student_classes` using the class and authenticated student IDs |
| Assessment ID and title | `assessments.assessment_id` and `assessments.name` |
| Earned and total points | `grades.point_grade` and `grades.point_total` |
| Question IDs, choices, answer keys, module assignment | MySQL assessment question and option tables and `assessments.module_id`. |

The current SQL primary key on `grades` stores one result per student and assessment. A backend that supports multiple attempts will need separate attempt records. Trainer authoring and the question-bank UI are outside this learner workflow.

## Running with Spring Boot and MySQL

1. Start with the current `SQL/LMS_DB.sql` in a local MySQL database, then apply `SQL/module4_backend.sql` once. Existing databases need the Module 4 migration after the base tables are in place.
2. Use a local `users` row with role `STUDENT`, a unique email, and a raw BCrypt hash in the `password` column. Use an existing teacher and course, or set the teacher ID in `SQL/module4_sample_course.sql` and run that script once to create a sample course and quiz. Use bind parameters or your existing user creation process when inserting account data.
3. Set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` for Spring Boot. From `backend`, start Spring Boot using `.\mvnw.cmd spring-boot:run` in PowerShell with the project's configured JDK.
4. Create `frontend/.env.local` containing `VITE_USE_MOCK=false`. Run `npm ci` and `npm run dev` from `frontend`; Vite forwards `/api` to Spring Boot on port 8080. Open `/dashboard/enrollment` and sign in with the local student email and password.
5. Open Course Details, enroll, then submit the sample assessment. Reload and sign in again to confirm the result persists in MySQL.

The existing shared login endpoints are placeholders on the integration branch's base. The temporary Module 4 form sends HTTP Basic credentials and keeps them in memory until page reload. Use loopback for local tests and HTTPS for any deployed use. When the team supplies shared authentication, replace this credential bridge and connect the Module 4 API to the shared authenticated principal.

| Method and path | Data |
| --- | --- |
| `GET /api/courses` | Course catalog and descriptions |
| `GET /api/v1/module4/progress` | Signed-in student's enrollment IDs and scores, plus assessment questions and options |
| `POST /api/v1/module4/enrollments/{courseId}` | JSON `{}`; returns 204 |
| `POST /api/v1/assessments/{assessmentId}/attempts` | JSON `{ "answers": { "question-id": "option-id" } }`; returns earned and total points |

The backend uses the account from authentication for enrollment and grades. It stores one score per student and assessment, consistent with the existing `grades` primary key. Course enrollment closes after the course end date. Assessment module IDs are stored as strings until the Lessons team supplies a shared module key. Correct-answer metadata stays on the server in backend mode.

## Five-question course assessments

Mock mode includes one five-question assessment for each of the 14 catalog courses, including inactive courses. The regular enrollment check still applies. Existing REST quiz links and recorded scores continue to work.

For backend mode, run `SQL/module4_course_assessments.sql` after the Module 4 schema migration and after loading your course rows. If using `SQL/module4_sample_course.sql`, run that sample first. The assessment seed matches the catalog titles to existing MySQL class IDs. It adds one quiz to matching classes without assessments and extends the original three-question REST sample when present. Existing grades and other assessments are preserved. Re-running the seed after a successful run does not add another quiz to the same class. Classes with titles outside the demo catalog need their own quiz content.
