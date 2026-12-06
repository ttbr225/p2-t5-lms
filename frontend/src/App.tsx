/** @file Defines guest, signed-in, dashboard, and learning-content routes. */

import { Route, Routes } from "react-router";
import GuestRoute from "./components/Routes/GuestRoute";
import ProtectedRoute from "./components/Routes/ProtectedRoute";
import CourseManager from "./components/dashboards/Home";
import ReviewGrid from "./components/Reviews/ReviewGrid";
import WriteReview from "./components/Reviews/Write_Review";
import {
  ClassListPage,
  ClassSyllabusPage,
} from "./features/curriculum/ClassSyllabusPages";
import {
  CreateCurriculumPage,
  CurriculumDetailPage,
  CurriculumListPage,
} from "./features/curriculum/CurriculumPages";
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
import AdminPage from "./features/admin/AdminPage";
import About from "./pages/About";
import DashboardPage from "./pages/DashboardPage";
import LessonListPage from "./pages/LessonListPage";
import LessonEditorPage from "./pages/Lessons/LessonEditorPage";
import LessonPreviewPage from "./pages/Lessons/Temp_LessonPreviewPage";
import Temp_LessonEditorPage from "./pages/Lessons/Temp_LessonEditorPage";
import SavedLessonPage from "./pages/Lessons/SavedLessonPage";
import Login from "./pages/Login";
import ModuleDemoPage from "./pages/Modules/ModuleDemoPage";
import CourseModulesPage from "./pages/Modules/CourseModulesPage";
import NotifcationsPage from "./pages/NotificationsPage";
import Register from "./pages/Register";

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
          <Route index element={<CourseManager />} />
          <Route path="enrollment" element={<EnrollmentPage />} />
          <Route path="enrollment/:courseId" element={<CourseDetailsPage />} />
          <Route path="assessments" element={<AssessmentsPage />} />
          <Route
            path="assessments/:assessmentId"
            element={<AssessmentPage />}
          />
          <Route path="lessons" element={<LessonListPage />} />
          <Route path="course-paths" element={<CurriculumListPage />} />
          <Route path="course-paths/new" element={<CreateCurriculumPage />} />
          <Route
            path="course-paths/:curriculumId"
            element={<CurriculumDetailPage />}
          />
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
          <Route index element={<CourseManager />} />
        </Route>

        <Route path="/teacher/dashboard" element={<DashboardPage teacher />}>
          <Route index element={<CourseManager />} />
          <Route path="assignments" element={<TeacherAssignmentsPage />} />
          <Route
            path="assignments/:assignmentId"
            element={<TeacherAssignmentRoster />}
          />
        </Route>

        <Route path="/admin/dashboard" element={<DashboardPage />}>
          <Route index element={<CourseManager />} />
        </Route>
        <Route path="/admin" element={<AdminPage />} />

        <Route
          path="/student/notifications"
          element={<NotifcationsPage />}
        />
        <Route
          path="/teacher/notifications"
          element={<NotifcationsPage />}
        />
        <Route
          path="/admin/notifications"
          element={<NotifcationsPage />}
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
