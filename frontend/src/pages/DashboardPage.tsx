import { useState } from 'react';
import CourseManager from '../components/dashboards/Home';
import '../styles/dashboard-theme.css';
import type { NavKey } from '../types';

export default function DashboardPage() {
  const [active] = useState<NavKey>('courses');

  return (
    <div className="dashboard-app">
      <div className="main">
        <main className="content">
          {active === 'courses' ? <CourseManager /> : <p>Coming soon</p>}
        </main>
      </div>
    </div>
  );
}