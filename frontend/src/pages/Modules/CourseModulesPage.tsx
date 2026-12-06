/** @file Displays published course modules loaded through Spring from the databases. */
import { Link, Navigate, useLocation, useParams, useSearchParams } from "react-router";
import { LuBookOpen, LuLayers } from "react-icons/lu";
import type { Role } from "../../types";
import { useAuth } from "../../hooks/useAuth";
import { usePublishedCourseModules } from "../../hooks/usePublishedCourseModules";
import { toFrontendRole } from "../../utils/toFrontendRole";
import { courseModulesPath } from "../../features/learningContent/learningContent";
import PublishedCourseModuleCard from "../../components/Modules/PublishedCourseModuleCard";
import "../../styles/Modules/CourseModules.css";
import "../../styles/Lessons/LessonEditorForm.css";

/** Uses the real signed-in role for navigation; Spring checks access to the course. */
export default function CourseModulesPage({ role }: { role: Role }) {
  const { courseId: rawId } = useParams();
  const courseId = Number(rawId);
  const { user, loading: authLoading } = useAuth();
  const [search, setSearch] = useSearchParams();
  const editing = search.get("view") === "edit";
  const location = useLocation();
  const { data, error, loading } = usePublishedCourseModules(courseId, editing);
  if (authLoading) return <p role="status">Checking your account…</p>;
  if (!user) return <Navigate to="/login" replace />;
  const actualRole = toFrontendRole(user.role);
  if (actualRole !== role)
    return <Navigate to={courseModulesPath(actualRole, courseId)} replace />;
  if (editing && user.role === "STUDENT") return <Navigate to={courseModulesPath(actualRole, courseId)} replace />;
  const modules = data?.modules.filter((module) => editing || module.items.length > 0) ?? [];
  const lessonCount = modules.reduce((sum, module) =>
    sum + module.items.filter((item) => item.kind === "lesson").length, 0);
  return (
    <main className="learning-page learning-course-page">
      <div className="learning-container">
        <nav aria-label="Course navigation">
          <Link className="learning-back" to={`/${actualRole}/dashboard`}>← Back to courses</Link>
        </nav>
        <header className="learning-page__header learning-course-hero">
          <div>
            <p className="learning-eyebrow">Course {courseId} · Learning content</p>
            <h1>{data?.courseTitle ?? "Course modules"}</h1>
            <p>Build your understanding, one lesson at a time.</p>
          </div>
          <span className="learning-hero-symbol" aria-hidden="true"><LuLayers /></span>
        </header>
        {data?.canManage && (
          <div className="lesson-form__view-controls" role="group" aria-label="Course view">
            <button type="button" className="learning-button learning-button--secondary" aria-pressed={editing}
              onClick={() => setSearch({ view: "edit" })}>Edit mode</button>
            <button type="button" className="learning-button learning-button--secondary" aria-pressed={!editing}
              onClick={() => setSearch({})}>Student preview</button>
          </div>
        )}
        {location.state?.savedMessage && <p className="learning-notice" role="status">{location.state.savedMessage}</p>}
        {loading && <p role="status">Loading modules…</p>}
        {error && <p className="learning-error" role="alert">{error}</p>}
        {data && !loading && !error && (
          <>
            <div className="learning-course-overview">
              <div><LuLayers aria-hidden="true" /><strong>{modules.length}</strong><span>Modules</span></div>
              <div><LuBookOpen aria-hidden="true" /><strong>{lessonCount}</strong><span>{editing ? "Lessons" : "Published lessons"}</span></div>
            </div>
            <div className="learning-module-list">
              {modules.map((module, index) => (
                <PublishedCourseModuleCard key={module.id} module={module} number={index + 1}
                  courseId={courseId} role={actualRole} editing={editing && data.canManage} />
              ))}
            </div>
            {!modules.length && <p className="learning-empty">{editing ? "No lessons have been added yet." : "No published content is available yet."}</p>}
          </>
        )}
      </div>
    </main>
  );
}
