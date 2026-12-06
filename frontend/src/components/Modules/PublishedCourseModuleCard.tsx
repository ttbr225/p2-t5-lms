/** @file Displays a real module's published links using the existing course styling. */
import { Link } from "react-router";
import { LuBookOpen, LuClipboardList, LuLayers, LuPencil, LuPlus } from "react-icons/lu";
import type { Role } from "../../types";
import type { PublishedCourseModule } from "../../interfaces/Modules/PublishedCourseModule";
import { lessonEditorPath, lessonViewPath } from "../../features/learningContent/learningContent";
import { assessmentPath } from "../../features/module4/assessment";

type Props = { module: PublishedCourseModule; number: number; courseId: number; role: Role; editing?: boolean };

/** Preserves the server's item order; lesson bodies load only after a link is opened. */
export default function PublishedCourseModuleCard({ module, number, courseId, role, editing = false }: Props) {
  if (!module.items.length && !editing) return null;
  return (
    <section className="learning-module" aria-label={`Module ${module.name}`}>
      <header className="learning-module__header">
        <div className="learning-module__identity">
          <span className="learning-module__symbol"><LuLayers aria-hidden="true" /></span>
          <div className="learning-module__name">
            <p className="learning-module__number">Module {String(number).padStart(2, "0")}</p>
            <h2>{module.name}</h2>
          </div>
        </div>
        {editing && <div className="learning-module__actions"><div className="learning-module__action-buttons">
          <Link className="learning-button learning-button--create learning-button--small learning-button--module-action"
            to={lessonEditorPath(role, courseId, module.id)}><LuPlus aria-hidden="true" />Add lesson</Link>
          <button type="button" className="learning-button learning-button--create learning-button--small learning-button--module-action"
            disabled title="Assignment creation will be connected with the assessment feature."><LuPlus aria-hidden="true" />Add assignment</button>
        </div></div>}
      </header>
      <ol className="learning-module__items">
        {module.items.map((item) => {
          const href = item.kind === "lesson" && item.lessonId
            ? editing ? lessonEditorPath(role, courseId, module.id, item.lessonId) : lessonViewPath(role, courseId, item.lessonId)
            : item.kind === "assessment" && item.assessmentId !== null
              ? assessmentPath(item.assessmentId)
              : undefined;
          return (
            <li key={item.id}>
              <div className="learning-content-row">
                <span className="learning-content-row__icon" aria-hidden="true">
                  {item.kind === "lesson" ? <LuBookOpen /> : <LuClipboardList />}
                </span>
                <div className="learning-content-row__main">
                  {href ? <Link draggable={false} to={href}>{item.title}</Link> : <span>{item.title}</span>}
                  <p className="learning-content-row__meta"><span>{item.kind}</span></p>
                </div>
                {editing && item.kind === "lesson" && item.lessonId && (
                  <div className="learning-content-row__actions">
                    <Link className="learning-button learning-button--secondary learning-button--small learning-button--row-action"
                      to={lessonEditorPath(role, courseId, module.id, item.lessonId)}><LuPencil aria-hidden="true" />Edit</Link>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
