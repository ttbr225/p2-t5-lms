import { Routes, Route } from 'react-router';
import DashboardPage from './pages/DashboardPage';
import LessonPreviewPage from './pages/Lessons/Temp_LessonPreviewPage.tsx';
function App() {
  return (
    <Routes>
      <Route path="/" element={<h1>Home</h1>} />
      <Route path="/login" element={<h1>Login</h1>} />
      <Route path="/register" element={<h1>Register</h1>} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/lesson-preview" element={<LessonPreviewPage />} />
    </Routes>
  )
}

export default App