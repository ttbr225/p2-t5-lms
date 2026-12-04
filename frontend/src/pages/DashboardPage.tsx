import { NavLink, Outlet } from 'react-router';
import { assessmentsPath } from '../features/module4/assessment';
import '../styles/dashboard-theme.css';

export default function DashboardPage() {
  return (
    <div className="dashboard-app">
      <div className="main">
        <main className="content">
          <nav className="m4-nav" aria-label="Dashboard">
            <NavLink to="." end>Courses</NavLink>
            <NavLink to="/dashboard/lessons">Lessons</NavLink>
            <NavLink to="/dashboard/curriculum">Curriculum</NavLink>
            <NavLink to={assessmentsPath}>Assessments</NavLink>
          </nav>
          <Outlet />
        </main>
      </div>
    </div>
  );
}