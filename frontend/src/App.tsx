import { Route, Routes } from "react-router";
import DashboardPage from "./pages/DashboardPage";
import CourseManager from "./components/dashboards/Home";
import { AssessmentPage, AssessmentsPage, CourseDetailsPage, EnrollmentPage } from "./features/module4/Module4Pages";
import { CurriculumListPage, CurriculumDetailPage, CreateCurriculumPage} from "./features/curriculum/CurriculumPages";
import LessonListPage from "./pages/LessonListPage";
import NotifcationsPage from "./pages/NotificationsPage";
import LessonPreviewPage from "./pages/Lessons/Temp_LessonPreviewPage.tsx";
import Temp_LessonEditorPage from "./pages/Lessons/Temp_LessonEditorPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<h1>Home</h1>} />
      <Route path="/login" element={<h1>Login</h1>} />
      <Route path="/register" element={<h1>Register</h1>} />
      <Route path="/dashboard" element={<DashboardPage />}>
        <Route index element={<CourseManager role="student" />} />
        <Route path="enrollment" element={<EnrollmentPage />} />
        <Route path="enrollment/:courseId" element={<CourseDetailsPage />} />
        <Route path="assessments" element={<AssessmentsPage />} />
        <Route path="assessments/:assessmentId" element={<AssessmentPage />} />
        <Route path="lessons" element={<LessonListPage />} />
        <Route path="curriculum" element={<CurriculumListPage />} />
        <Route path="curriculum/new" element={<CreateCurriculumPage />} />
        <Route path="curriculum/:curriculumId" element={<CurriculumDetailPage />}/>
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
      <Route path="/student/notifications" element={<NotifcationsPage role="student" />}/>
      <Route path="/teacher/notifications" element={<NotifcationsPage role="teacher" />}/>
      <Route path="/admin/notifications" element={<NotifcationsPage role="admin" />}/>
      <Route path="/lesson-preview" element={<LessonPreviewPage />} />
      <Route path="/lesson-editor-demo" element={<Temp_LessonEditorPage />} />
    </Routes>
  );
}

export default App;
