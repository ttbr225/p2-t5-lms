import { useEffect, useState } from 'react';
import { LuArrowLeft } from 'react-icons/lu';
import { Link } from 'react-router';
import NotificationCenter from '../components/notifications/NotificationCenter';
import type { CourseOption } from '../components/notifications/types';
import { getCurrentUser } from '../currentUser';
import { getCourses } from '../services/courseService';
import '../styles/dashboard-theme.css';
import type { Role } from '../types';

export default function NotifcationsPage({role}: {role: Role}){
    const [courses, setCourses] = useState<CourseOption[]>([]);

    useEffect(() => {
        if(role === 'student') return;
        getCourses()
            .then((list) => setCourses(list.map((c) => ({id: c.id, title: c.title}))))
            .catch(() => setCourses([]));
    }, [role]);

    return(
        <div className = "dashboard-app">
            <div className = "main">
                <main className = "content">
                    <Link to = {`/${role}/dashboard`} className = "back-link">
                        <LuArrowLeft /> Back to dashboard
                    </Link>
                    <NotificationCenter user = {getCurrentUser(role)} courses = {courses} />
                </main>
            </div>
        </div>
    );
}