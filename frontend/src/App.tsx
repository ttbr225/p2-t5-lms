import { Route, Routes } from 'react-router'
import DashboardPage from './pages/DashboardPage'
import NotifcationsPage from './pages/NotificationsPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<h1>Home</h1>} />
      <Route path="/login" element={<h1>Login</h1>} />
      <Route path="/register" element={<h1>Register</h1>} />
      <Route path="/student/dashboard" element={<DashboardPage role = "student"/>} />
      <Route path="/teacher/dashboard" element={<DashboardPage role = "teacher"/>} />
      <Route path="/admin/dashboard" element={<DashboardPage role = "admin"/>} /> 
      <Route path="/student/notifications" element={<NotifcationsPage role = "student"/>} />     
      <Route path="/teacher/notifications" element={<NotifcationsPage role = "teacher"/>} />    
      <Route path="/admin/notifications" element={<NotifcationsPage role = "admin"/>} />    
    </Routes>
  )
}

export default App