import { NavLink, Outlet } from 'react-router';
import { assessmentsPath } from '../features/module4/assessment';
import '../styles/dashboard-theme.css';

export default function DashboardPage() {
import { useState } from 'react';
import Home from '../components/dashboards/Home';
import '../styles/dashboard-theme.css';
import type { NavKey, Role } from '../types';

export default function DashboardPage({role} : {role : Role}) {
  const [active] = useState<NavKey>('courses');

  return (
    <div className="dashboard-app">
      <div className="main">
        <main className="content">
          <nav className="m4-nav" aria-label="Dashboard">
            <NavLink to="/dashboard" end>Courses</NavLink>
            <NavLink to="/dashboard/lessons">Lessons</NavLink>
            <NavLink to={assessmentsPath}>Assessments</NavLink>
          </nav>
          <Outlet />
          {active === 'courses' ? <Home role = {role}/> : <p>Coming soon</p>}
        </main>
      </div>
    </div>
  );
}
