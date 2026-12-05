/** @file Defines application routes, including temporary lesson preview pages. */

import { Route, Routes } from "react-router";
import DashboardPage from "./pages/DashboardPage";
import CourseManager from "./components/dashboards/Home";
import {
  AssessmentPage,
  AssessmentsPage,
  CourseDetailsPage,
  EnrollmentPage,
} from "./features/module4/Module4Pages";
import {
  CurriculumListPage,
  CurriculumDetailPage,
  CreateCurriculumPage,
} from "./features/curriculum/CurriculumPages";
import LessonListPage from "./pages/LessonListPage";
import NotifcationsPage from "./pages/NotificationsPage";
import ReviewGrid from "./components/Reviews/ReviewGrid";
import WriteReview from "./components/Reviews/Write_Review";
import Login from "./pages/Login.tsx";
import Register from "./pages/Register.tsx";
import LessonPreviewPage from "./pages/Lessons/Temp_LessonPreviewPage.tsx";
import Temp_LessonEditorPage from "./pages/Lessons/Temp_LessonEditorPage";
import CourseModulesPage from "./pages/Modules/CourseModulesPage";
import ModuleDemoPage from "./pages/Modules/ModuleDemoPage";
import LessonEditorPage from "./pages/Lessons/LessonEditorPage";
import SavedLessonPage from "./pages/Lessons/SavedLessonPage";

/** Connects each URL to its page and groups dashboard child routes. */
function App() {
  return (
    <Routes>
      <Route path="/" element={<h1>Home</h1>} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/dashboard" element={<DashboardPage />}>
        <Route index element={<CourseManager role="student" />} />
        <Route path="enrollment" element={<EnrollmentPage />} />
        <Route path="enrollment/:courseId" element={<CourseDetailsPage />} />
        <Route path="assessments" element={<AssessmentsPage />} />
        <Route path="assessments/:assessmentId" element={<AssessmentPage />} />
        <Route path="lessons" element={<LessonListPage />} />
        <Route path="curriculum" element={<CurriculumListPage />} />
        <Route path="curriculum/new" element={<CreateCurriculumPage />} />
        <Route
          path="curriculum/:curriculumId"
          element={<CurriculumDetailPage />}
        />
        <Route
          path="review_test"
          element={
            <>
              <ReviewGrid />
              <br />
              <WriteReview
                classId={1}
                className="Full Stack Web Development"
                instructorName="Dr. Sarah Chen"
                onSubmit={() => {}}
              />
            </>
          }
        />
      </Route>

      <Route path="/student/dashboard" element={<DashboardPage />}>
        <Route index element={<CourseManager role="student" />} />
      </Route>
      <Route path="/teacher/dashboard" element={<DashboardPage />}>
        <Route index element={<CourseManager role="teacher" />} />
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
    </Routes>
  );
}

export default App;
