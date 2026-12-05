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

## Read assessment questions from MongoDB

1. Create the `lms_content` database with the `assignments_mongo` and `lessons_mongo` collections, including the unique index on `assignments_mongo.assignments_id`.
2. Apply the Module 4 MySQL schema and course-assessment seed from the previous sections. Populate the MySQL quiz data before importing.
3. Stop Spring Boot. In the PowerShell window you use to start it, set the following variables. Use the same MySQL connection variables as before.

   ```powershell
   $env:LMS_MONGO_URI = 'mongodb://localhost:27017/lms_content?serverSelectionTimeoutMS=5000'
   $env:LMS_MONGO_IMPORT_QUESTIONS = 'true'
   cd backend
   .\mvnw.cmd spring-boot:run
   ```

4. In a second PowerShell window, verify that the import populated MongoDB.

   ```powershell
   mongosh "mongodb://localhost:27017/lms_content" --eval 'db.assignments_mongo.countDocuments()'
   ```

   Expect the number of populated MySQL assessments. After verifying, stop Spring Boot and run `Remove-Item Env:LMS_MONGO_IMPORT_QUESTIONS` in the backend terminal. Restart Spring Boot with `LMS_MONGO_URI` still set.

5. With `VITE_USE_MOCK=false`, sign in, enroll, and open an ungraded assessment. Submit it and verify the score persists in MySQL.

The import matches MongoDB `assignments_id` and `class_id` to the existing MySQL IDs and initializes `created_at` on insert. It skips SQL assessments without questions and preserves existing MongoDB content. Once enabled, MongoDB supplies the ordered question and option arrays along with the server-side answer key. The student API returns question and option text without `correct_option_id`. MySQL still provides course and assessment metadata, users, enrollment and grades. Leave `LMS_MONGO_URI` unset to use the existing SQL question store. Lesson loading is outside this Module 4 integration.

## Teacher assignments and student attempts

The teacher assignment workflow requires MongoDB mode. Use the existing MySQL schema and Module 4 migration, set `LMS_MONGO_URI`, and keep `LMS_MONGO_IMPORT_QUESTIONS=false` after the one-time import. Spring Boot fills missing `start_at`, `due_by`, and `module_id` fields on previously imported documents from the corresponding MySQL class and assessment. For existing quizzes, the default window is the class dates in UTC, with the due date inclusive through the end of the day.

1. Open `/teacher/dashboard/assignments` and sign in with a teacher account that owns a class in MySQL.
2. Select the class and add multiple-choice questions to its reusable `question_bank` collection. Select questions from that bank to create an assignment. Enter a module ID agreed on with the Curriculum team and the opening and closing times in your local time zone.
3. Click an assignment to view its enrolled students. The first submitted attempt marks a student as completed. Each submitted attempt can have feedback.
4. Sign in as an enrolled student under `/dashboard/assessments`. The assessment is open only during its scheduled window. Results show points, a percentage, and teacher feedback when present.

MongoDB stores new scores and feedback in `assessment_attempts`, with one document keyed by MySQL class and student IDs. Three attempts are shared across all assessments in a course. Existing MySQL grades remain visible and count toward that limit. Existing SQL-only mode continues to use its single result per assessment and does not support teacher publishing. The SQL `assessments` table still supplies shared assessment IDs, while assignment dates, question snapshots, and the module ID are stored in `assignments_mongo`. Saved question snapshots keep published quizzes independent of future bank changes. The teacher API returns answer keys only to the course owner. The student API continues to omit answer keys.
