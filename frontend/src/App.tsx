import { Route, Routes } from 'react-router'
import DashboardPage from './pages/DashboardPage'
import CourseManager from './components/dashboards/Home'
import { AssessmentPage, AssessmentsPage, EnrollmentPage } from './features/module4/Module4Pages'

function App() {
  return (
    <Routes>
      <Route path="/" element={<h1>Home</h1>} />
      <Route path="/login" element={<h1>Login</h1>} />
      <Route path="/register" element={<h1>Register</h1>} />
      <Route path="/dashboard" element={<DashboardPage />}>
        <Route index element={<CourseManager />} />
        <Route path="enrollment" element={<EnrollmentPage />} />
        <Route path="assessments" element={<AssessmentsPage />} />
        <Route path="assessments/:assessmentId" element={<AssessmentPage />} />
      </Route>
    </Routes>
  )
}

export default App
