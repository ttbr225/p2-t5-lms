import { useEffect, useMemo, useState } from 'react';
import { LuSearch } from 'react-icons/lu';
import { useNavigate } from 'react-router';
import { useAuth } from '../../hooks/useAuth';
import { getCourseCatalog, getCourses } from '../../services/courseService';
import '../../styles/dashboard-theme.css';
import type { Course, Role } from '../../types';
import NotificationBell from '../notifications/NotificationBell';
import CourseCard from './CourseCard';
import './Home.css';
import Pagination from './Pagination';
import PromoCard from './PromoCard';

type SortKey = 'newest' | 'title';


    
export default function Home(){
    const {user} = useAuth();
    const role = (user?.role.toLowerCase() ?? 'student') as Role;
    const me = {id: user?.userId ?? 0, role: (user?.role.toLowerCase() ?? 'student') as Role};
    const[courses, setCourses] = useState<Course[]>([]);
    const[loading, setLoading] = useState(true);
    const[error, setError] = useState<string | null>(null);

    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('All');
    const [instructor, setInstructor] = useState('All');
    const [sort, setSort] = useState<SortKey>('newest');
    // 7 courses + 1 promo card = 2 full rows of 4, teachers/admins no promo card
    const [perPage, setPerPage] = useState(role === 'student' ? 7 : 8); 
    const perPageOptions = role === 'student' ? [7, 11, 15] : [8, 12, 16];
    const [page, setPage] = useState(1);

    type StatusFilter = 'all' | 'active' | 'inactive';

    const [status, setStatus] = useState<StatusFilter>('active');

    useEffect(() => {
        let active = true;
        const loadCourses = role === 'student' ? getCourses() : getCourseCatalog();
        loadCourses
            .then((loadedCourses) => { if (active) setCourses(loadedCourses); })
            .catch((e: Error) => { if (active) setError(e.message); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [role]);

    const categories = useMemo(() => ['All', ...new Set(courses.map((c) => c.category))], [courses]);
    const instructors = useMemo(() => ['All', ...new Set(courses.map((c) => c.instructor))], [courses]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        const list = courses.filter(
            (c) =>
                (status === 'all' || (status === 'active' ? c.isActive : !c.isActive)) &&
                (category === 'All' || c.category === category) &&
                (instructor === 'All' || c.instructor === instructor) &&
                (!q || c.title.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q)),
        );
        switch (sort) {
        case 'title': return [...list].sort((a, b) => a.title.localeCompare(b.title));
        default: return [...list].sort((a, b) => b.id - a.id);
        }
 }, [courses, query, category, instructor, sort, status]);


const filterKey = [query, category, instructor, sort, perPage, status].join('|');
const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
}
  
const counts = {
    all: courses.length,
    active: courses.filter((c) => c.isActive).length,
    inactive: courses.filter((c) => !c.isActive).length,
};
const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
const visible = filtered.slice((page - 1) * perPage, page * perPage);

const navigate = useNavigate();
const handleExplore = () => navigate('/dashboard/enrollment');
const handleCreate = () => null; //Create courses logic here
const handleRequests = () => navigate('/admin');

return(
    <section>
        <div className = "page-header">
            <div>
                <h1 className = "page-title">{role.charAt(0).toUpperCase() + role.slice(1)} Dashboard</h1>
            </div>
            <div className = "header-actions">
                {role === 'admin' && (
                    <button className="btn btn-primary" onClick={handleRequests}>Administrator Tools</button>
                )}
                {role === 'student' && (
                   <button className="btn btn-primary" onClick={handleExplore}>Enroll</button>
                )}
                {(role === 'teacher' || role === 'admin') && (
                    <button className="btn btn-primary" onClick={handleCreate}>Create Courses</button>
                )}
                <NotificationBell user={me} onViewAll={() => navigate(`/notifications`)} />
            </div>
        </div>

        <div className="toolbar">
            <label className="search">
                <LuSearch />
                <input
                    type="search"
                    placeholder="Search courses…"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                />
            </label>

            <div className="status-tabs" role="tablist">
                {(['all', 'active', 'inactive'] as const).map((s) => (
                    <button
                    key={s}
                    role="tab"
                    aria-selected={status === s}
                    className={`status-tab ${status === s ? 'is-active' : ''}`}
                    onClick={() => { setStatus(s); setPage(1); }}
                    >
                    {s[0].toUpperCase() + s.slice(1)}
                    <span className="tab-count">{counts[s]}</span>
                    </button>
                ))}
            </div>

            <div className="filters">
                <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Category">
                    {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All categories' : c}</option>)}
                </select>

                {role !== 'teacher' && (
                    <select value={instructor} onChange={(e) => { setInstructor(e.target.value); setPage(1); }} aria-label="Instructor">
                        {instructors.map((i) => <option key={i} value={i}>{i === 'All' ? 'All instructors' : i}</option>)}
                    </select>
                )}

                <select value={sort} onChange={(e) => { setSort(e.target.value as SortKey); setPage(1); }} aria-label="Sort">
                    <option value="newest">Newest</option>
                    <option value="title">Title A–Z</option>
                </select>
            </div>
        </div>

        
    {loading && <p className="state">Loading courses…</p>}
    {error && <p className="state state-error">{error}</p>}

    {!loading && !error && (
        <>
          <div className="course-grid">
            {visible.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                role={role}
              />
            ))}
            {visible.length === 0 && <p className="state">No courses match your filters.</p>}
            {role === 'student' && (
                <PromoCard onCreate={handleExplore} />
            )}
          </div>

          <div className="grid-footer">
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            <label className="per-page">
              Show
              <select value={perPage} onChange={(e) => setPerPage(Number(e.target.value))}>
                {perPageOptions.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              per page
            </label>
          </div>
        </>
      )}
    </section>
);
}
