import { Route, Routes } from 'react-router'
import DashboardPage from './pages/DashboardPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<h1>Home</h1>} />
      <Route path="/login" element={<h1>Login</h1>} />
      <Route path="/register" element={<h1>Register</h1>} />
      <Route path="/student/dashboard" element={<DashboardPage role = "student"/>} />
      <Route path="/instructor/dashboard" element={<DashboardPage role = "instructor"/>} />
      <Route path="/admin/dashboard" element={<DashboardPage role = "admin"/>} />      
    </Routes>
  )
}

export default App