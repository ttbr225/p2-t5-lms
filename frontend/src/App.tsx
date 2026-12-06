import { TeacherAssignmentRoster, TeacherAssignmentsPage } from './features/module4/TeacherAssignmentsPage';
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
import {
  ClassListPage,
  ClassSyllabusPage,
} from "./features/curriculum/ClassSyllabusPages";
import LessonListPage from "./pages/LessonListPage";
import NotifcationsPage from "./pages/NotificationsPage";
import ReviewGrid from "./components/Reviews/ReviewGrid";
import WriteReview from "./components/Reviews/Write_Review";
import Login from "./pages/Login.tsx";
import Register from "./pages/Register.tsx";
import LessonPreviewPage from "./pages/Lessons/Temp_LessonPreviewPage.tsx";
import Temp_LessonEditorPage from "./pages/Lessons/Temp_LessonEditorPage";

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
        <Route path="course-paths" element={<CurriculumListPage />} />
        <Route path="course-paths/new" element={<CreateCurriculumPage />} />
        <Route
          path="course-paths/:curriculumId"
          element={<CurriculumDetailPage />}
        />
        <Route path="classes" element={<ClassListPage />} />
        <Route path="classes/:classId" element={<ClassSyllabusPage />} />
        <Route path="WriteReview" element={<><WriteReview userId={990003} classId={991002} className={"Review Endpoint Same-Category Class"}/>
          <br/> <ReviewGrid classId={991002}/></>} />
      </Route>

      <Route path="/student/dashboard" element={<DashboardPage />}>
        <Route index element={<CourseManager role="student" />} />
      </Route>
      <Route path="/teacher/dashboard" element={<DashboardPage teacher />}>
        <Route index element={<CourseManager role="teacher" />} />
        <Route path="assignments" element={<TeacherAssignmentsPage />} />
        <Route path="assignments/:assignmentId" element={<TeacherAssignmentRoster />} />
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
    </Routes>
  );
}

export default App;
