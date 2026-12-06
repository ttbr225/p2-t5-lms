/** @file Defines guest, signed-in, dashboard, and learning-content routes. */

import { Route, Routes } from "react-router";
import ProtectedRoute from "./components/Routes/ProtectedRoute";
import GuestRoute from "./components/Routes/GuestRoute";

import DashboardPage from "./pages/DashboardPage";
import CourseManager from "./components/dashboards/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import About from "./pages/About";

import {
  AssessmentPage,
  AssessmentsPage,
  CourseDetailsPage,
  EnrollmentPage,
} from "./features/module4/Module4Pages";
import {
  TeacherAssignmentRoster,
  TeacherAssignmentsPage,
} from "./features/module4/TeacherAssignmentsPage";
// Course Paths — shelved until the scoped class specs are met; restore for the USP.
// import {
//   CurriculumListPage,
//   CurriculumDetailPage,
//   CreateCurriculumPage,
// } from "./features/curriculum/CurriculumPages";
import {
  ClassListPage,
  ClassSyllabusPage,
} from "./features/curriculum/ClassSyllabusPages";

import LessonListPage from "./pages/LessonListPage";
import NotifcationsPage from "./pages/NotificationsPage";
import ReviewGrid from "./components/Reviews/ReviewGrid";
import WriteReview from "./components/Reviews/Write_Review";

import LessonPreviewPage from "./pages/Lessons/Temp_LessonPreviewPage";
import Temp_LessonEditorPage from "./pages/Lessons/Temp_LessonEditorPage";
import CourseModulesPage from "./pages/Modules/CourseModulesPage";
import ModuleDemoPage from "./pages/Modules/ModuleDemoPage";
import LessonEditorPage from "./pages/Lessons/LessonEditorPage";
import SavedLessonPage from "./pages/Lessons/SavedLessonPage";

/** Connects URLs to pages while preserving the team's existing login guard. */
function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/" element={<About />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />}>
          <Route index element={<CourseManager role="student" />} />
          <Route path="enrollment" element={<EnrollmentPage />} />
          <Route path="enrollment/:courseId" element={<CourseDetailsPage />} />
          <Route path="assessments" element={<AssessmentsPage />} />
          <Route
            path="assessments/:assessmentId"
            element={<AssessmentPage />}
          />
          <Route path="lessons" element={<LessonListPage />} />
          {/* Course Paths — shelved until scoped specs are met; restore as the USP.
          <Route path="course-paths" element={<CurriculumListPage />} />
          <Route path="course-paths/new" element={<CreateCurriculumPage />} />
          <Route
            path="course-paths/:curriculumId"
            element={<CurriculumDetailPage />}
          />
          */}
          <Route path="classes" element={<ClassListPage />} />
          <Route path="classes/:classId" element={<ClassSyllabusPage />} />
          <Route
            path="WriteReview"
            element={
              <>
                <WriteReview
                  userId={990003}
                  classId={991002}
                  className="Review Endpoint Same-Category Class"
                />
                <br />
                <ReviewGrid classId={991002} />
              </>
            }
          />
        </Route>

        <Route path="/student/dashboard" element={<DashboardPage />}>
          <Route index element={<CourseManager role="student" />} />
        </Route>

        <Route path="/teacher/dashboard" element={<DashboardPage teacher />}>
          <Route index element={<CourseManager role="teacher" />} />
          <Route path="assignments" element={<TeacherAssignmentsPage />} />
          <Route
            path="assignments/:assignmentId"
            element={<TeacherAssignmentRoster />}
          />
        </Route>

        <Route path="/admin/dashboard" element={<DashboardPage />}>
          <Route index element={<CourseManager role="admin" />} />
        </Route>

        <Route
          path="/student/notifications"
          element={<NotifcationsPage role="student" />}
        />
        <Route
          path="/teacher/notifications"
          element={<NotifcationsPage role="teacher" />}
        />
        <Route
          path="/admin/notifications"
          element={<NotifcationsPage role="admin" />}
        />

        <Route path="/lesson-preview" element={<LessonPreviewPage />} />
        <Route path="/lesson-editor-demo" element={<Temp_LessonEditorPage />} />
        <Route path="/module3-demo" element={<ModuleDemoPage />} />

        {(["student", "teacher", "admin"] as const).map((role) => (
          <Route key={role}>
            <Route
              path={`/${role}/courses/:courseId/modules`}
              element={<CourseModulesPage role={role} />}
            />
            <Route
              path={`/${role}/courses/:courseId/modules/:moduleId/lessons/new`}
              element={<LessonEditorPage role={role} />}
            />
            <Route
              path={`/${role}/courses/:courseId/modules/:moduleId/lessons/:lessonId/edit`}
              element={<LessonEditorPage role={role} />}
            />
            <Route
              path={`/${role}/courses/:courseId/lessons/:lessonId`}
              element={<SavedLessonPage role={role} />}
            />
          </Route>
        ))}
      </Route>
    </Routes>
  );
}

export default App;
