import { Route, Routes } from 'react-router'
import DashboardPage from './pages/DashboardPage'
import CourseManager from './components/dashboards/Home'
import { AssessmentPage, AssessmentsPage,CourseDetailsPage, EnrollmentPage } from './features/module4/Module4Pages'
import LessonListPage from './pages/LessonListPage'
import NotifcationsPage from './pages/NotificationsPage'
import LessonPreviewPage from './pages/Lessons/Temp_LessonPreviewPage.tsx';
import Login from './pages/Login.tsx'
import Register from './pages/Register.tsx'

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
      <Route path="/student/notifications" element={<NotifcationsPage role = "student"/>} />     
      <Route path="/teacher/notifications" element={<NotifcationsPage role = "teacher"/>} />    
      <Route path="/admin/notifications" element={<NotifcationsPage role="admin" />} />    
      <Route path="/lesson-preview" element={<LessonPreviewPage />} />
    </Routes>
  )
}

export default App
