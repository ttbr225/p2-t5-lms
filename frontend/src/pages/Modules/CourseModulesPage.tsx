/** @file Displays a course's ordered modules and the teacher's module controls. */
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import type { Role } from "../../types";
import { getLearningDemoActor } from "../../features/learningContent/demoActor";
import { canManageCourse } from "../../features/learningContent/learningContent";
import { useCourseContent } from "../../features/learningContent/useCourseContent";
import {
  createCourseModule,
  deleteCourseModule,
  deleteLesson,
  renameCourseModule,
  reorderModuleItems,
} from "../../features/learningContent/learningContentService";
import CourseModuleCard from "../../components/Modules/CourseModuleCard";
import ModuleNameForm from "../../components/Modules/ModuleNameForm";
import "../../styles/Modules/CourseModules.css";

/** Shows published lessons to students and management tools to authorized demo actors. */
export default function CourseModulesPage({ role }: { role: Role }) {
  const { courseId: rawId } = useParams();
  const courseId = Number(rawId);
  const actor = useMemo(() => getLearningDemoActor(role), [role]);
  const { data, error, refresh } = useCourseContent(actor, courseId);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const canManage = canManageCourse(actor, courseId);
  /** Saves a change, then reloads the list so the displayed order matches saved data. */
  async function change(action: () => Promise<void>, message: string) {
    setPending(true);
    setFailure("");
    setNotice("");
    try {
      await action();
      await refresh();
      setNotice(message);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not save this change.";
      setFailure(message);
      throw error;
    } finally {
      setPending(false);
    }
  }
  /** Handles button actions without leaving an unhandled rejected promise. */
  function perform(action: () => Promise<void>, message: string) {
    void change(action, message).catch(() => {});
  }
  return (
    <main className="learning-page">
      <div className="learning-container">
        <nav aria-label="Course navigation">
          <Link className="learning-back" to={`/${role}/dashboard`}>
            ← Back to courses
          </Link>
        </nav>
        <header className="learning-page__header">
          <p className="learning-eyebrow">
            Course {courseId} · Learning content
          </p>
          <h1>{data?.courseTitle ?? "Course modules"}</h1>
          <p>
            {canManage
              ? "Organize lessons, write content, and publish it for your students."
              : "Explore the lessons and assessments in each module."}
          </p>
        </header>
        <p className="learning-demo-note">
          Browser demo: changes are saved in this browser.{" "}
          {role === "teacher" ? "This demo teacher manages course 8." : ""}
        </p>
        {error && (
          <p className="learning-error" role="alert">
            {error}
          </p>
        )}
        {failure && (
          <p className="learning-error" role="alert">
            {failure}
          </p>
        )}
        <p className="learning-notice" role="status">
          {notice}
        </p>
        {!data && !error && <p role="status">Loading modules…</p>}
        {data && (
          <>
            {canManage && (
              <section className="learning-create" aria-label="Create module">
                <h2>New module</h2>
                <ModuleNameForm
                  label="New module name"
                  submitLabel="Create module"
                  onSubmit={(name) =>
                    change(
                      () => createCourseModule(actor, courseId, name),
                      "Module created.",
                    )
                  }
                />
              </section>
            )}
            <div className="learning-module-list" aria-busy={pending}>
              {data.modules.map((module) => (
                <CourseModuleCard
                  key={module.id}
                  module={module}
                  content={data}
                  actor={actor}
                  canManage={canManage}
                  pending={pending}
                  onRename={(name) =>
                    change(
                      () =>
                        renameCourseModule(actor, courseId, module.id, name),
                      "Module renamed.",
                    )
                  }
                  onDeleteModule={() => {
                    if (
                      window.confirm(
                        `Delete the empty module “${module.name}”?`,
                      )
                    )
                      perform(
                        () => deleteCourseModule(actor, courseId, module.id),
                        "Module deleted.",
                      );
                  }}
                  onDeleteLesson={(id, title) => {
                    if (
                      window.confirm(
                        `Delete “${title}”? This removes both its draft and published version.`,
                      )
                    )
                      perform(
                        () => deleteLesson(actor, courseId, module.id, id),
                        "Lesson deleted.",
                      );
                  }}
                  onReorder={(items) =>
                    perform(
                      () =>
                        reorderModuleItems(actor, courseId, module.id, items),
                      "Content order saved.",
                    )
                  }
                />
              ))}
            </div>
            {!canManage &&
              !data.lessons.length &&
              !data.externalItems.length && (
                <p className="learning-empty">
                  No published content is available yet.
                </p>
              )}
          </>
        )}
      </div>
    </main>
  );
}
