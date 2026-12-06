import { NavLink, Outlet, useNavigate } from 'react-router';
import { assessmentsPath } from '../features/module4/assessment';
import { useAuth } from '../hooks/useAuth';
import { logout } from '../api/authService';
import Button from '../components/Button';
import '../styles/dashboard-theme.css';

export default function DashboardPage({ teacher = false }: { teacher?: boolean }) {
    const { setUser } = useAuth();
    const navigate = useNavigate();

    async function handleLogout() {
        try {
            await logout();
            setUser(null);
            navigate('/login');
        } catch (error) {
            console.error('Logout failed', error);
        }
    }

    return (
        <div className="dashboard-app">
            <div className="main">
                <main className="content">
                    <nav className="m4-nav flex items-center" aria-label="Dashboard">
                        <NavLink to="." end>Courses</NavLink>
                        <NavLink to="/dashboard/classes">Classes</NavLink>
                        <NavLink to="/dashboard/lessons">Lessons</NavLink>
                        {/* Course Paths — shelved until scoped specs are met; restore as the USP.
                        <NavLink to="/dashboard/course-paths">Course Paths</NavLink>
                        */}

                        {teacher
                            ? <NavLink to="/teacher/dashboard/assignments">Assignments</NavLink>
                            : <NavLink to={assessmentsPath}>Assessments</NavLink>
                        }

                        <div className="ml-auto">
                            <Button
                                label="Logout"
                                type="button"
                                onClick={handleLogout}
                                className="border! text-center! bg-[#00A6FB]! text-white! text-sm! rounded-lg py-1! px-3! hover:cursor-pointer hover:bg-[#0582ca]!"
                            />
                        </div>
                    </nav>

                    <Outlet />
                </main>
            </div>
        </div>
    );
}
