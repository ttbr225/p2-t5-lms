import { TeacherAssignmentRoster, TeacherAssignmentsPage } from './features/module4/TeacherAssignmentsPage';
/** @file Defines application routes, including temporary lesson preview pages. */

import { Route, Routes } from "react-router";
import CourseManager from "./components/dashboards/Home";
import ReviewGrid from "./components/Reviews/ReviewGrid";
import WriteReview from "./components/Reviews/Write_Review";
import GuestRoute from './components/Routes/GuestRoute.tsx';
import ProtectedRoute from './components/Routes/ProtectedRoute.tsx';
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
import About from './pages/About.tsx';
import DashboardPage from "./pages/DashboardPage";
import LessonListPage from "./pages/LessonListPage";
import Temp_LessonEditorPage from "./pages/Lessons/Temp_LessonEditorPage";
import LessonPreviewPage from "./pages/Lessons/Temp_LessonPreviewPage.tsx";
import Login from "./pages/Login.tsx";
import NotifcationsPage from "./pages/NotificationsPage";
import Register from "./pages/Register.tsx";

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
          <Route path="assessments/:assessmentId" element={<AssessmentPage />} />
          <Route path="lessons" element={<LessonListPage />} />
          <Route path="curriculum" element={<CurriculumListPage />} />
          <Route path="curriculum/new" element={<CreateCurriculumPage />} />
          <Route
            path="curriculum/:curriculumId"
            element={<CurriculumDetailPage />}
          />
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
      </Route>
    </Routes>
  );
}

export default App;
