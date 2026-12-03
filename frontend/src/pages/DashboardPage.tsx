import { useState } from 'react';
import Home from '../components/dashboards/Home';
import '../styles/dashboard-theme.css';
import type { NavKey } from '../types';

export default function DashboardPage({role} : {role : String}) {
  const [active] = useState<NavKey>('courses');

  return (
    <div className="dashboard-app">
      <div className="main">
        <main className="content">
          {active === 'courses' ? <Home role = {role}/> : <p>Coming soon</p>}
        </main>
      </div>
    </div>
  );
}