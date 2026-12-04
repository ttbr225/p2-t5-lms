import { Route, Routes } from 'react-router'
import DashboardPage from './pages/DashboardPage'
import CourseManager from './components/dashboards/Home'
import { AssessmentPage, AssessmentsPage,CourseDetailsPage, EnrollmentPage } from './features/module4/Module4Pages'
import LessonListPage from './pages/LessonListPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<h1>Home</h1>} />
      <Route path="/login" element={<h1>Login</h1>} />
      <Route path="/register" element={<h1>Register</h1>} />
      <Route path="/dashboard" element={<DashboardPage />}>
        <Route index element={<CourseManager />} />
        <Route path="enrollment" element={<EnrollmentPage />} />
        <Route path="enrollment/:courseId" element={<CourseDetailsPage />} />
        <Route path="assessments" element={<AssessmentsPage />} />
        <Route path="assessments/:assessmentId" element={<AssessmentPage />} />
        <Route path="lessons" element={<LessonListPage />} />
      </Route>
    </Routes>
  )
}

export default App
