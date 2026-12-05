/** @file Coordinates module management, shared dragging, and deletion confirmations. */
import { useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";
import { Link, useParams } from "react-router";
import { LuLayers, LuBookOpen, LuArrowDownUp, LuPlus } from "react-icons/lu";
import type { Role } from "../../types";
import type { CourseModuleId } from "../../interfaces/Modules/CourseModule";
import type { LearningDrag } from "../../features/learningContent/learningContent";
import { getLearningDemoActor } from "../../features/learningContent/demoActor";
import {
  canManageCourse,
  moduleItemKey,
  sameModuleId,
} from "../../features/learningContent/learningContent";
import { useCourseContent } from "../../features/learningContent/useCourseContent";
import {
  createCourseModule,
  deleteCourseModule,
  deleteLesson,
  renameCourseModule,
  reorderModuleItems,
  reorderCourseModules,
  moveLessonToModule,
} from "../../features/learningContent/learningContentService";
import CourseModuleCard from "../../components/Modules/CourseModuleCard";
import ModuleNameForm from "../../components/Modules/ModuleNameForm";
import ConfirmationDialog from "../../components/shared/ConfirmationDialog";
import "../../styles/Modules/CourseModules.css";

type Confirmation = {
  title: string;
  description: string;
  label: string;
  action: () => Promise<void>;
  message: string;
};
/** Shows published content to students and course organization tools to demo managers. */
export default function CourseModulesPage({ role }: { role: Role }) {
  const { courseId: rawId } = useParams();
  const courseId = Number(rawId);
  const actor = useMemo(() => getLearningDemoActor(role), [role]);
  const { data, error, refresh } = useCourseContent(actor, courseId);
  const queuedDrop = useRef<(() => void) | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [drag, setDrag] = useState<LearningDrag | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const canManage = canManageCourse(actor, courseId);
  /** Reloads after each successful write, keeping displayed order aligned with storage. */
  async function change(action: () => Promise<void>, message: string) {
    setPending(true);
    setFailure("");
    setNotice("");
    try {
      await action();
      await refresh();
      setNotice(message);
    } catch (error) {
      setFailure(
        error instanceof Error ? error.message : "Could not save this change.",
      );
      throw error;
    } finally {
      setPending(false);
    }
  }
  /** Catches errors for ordinary buttons; failed operations stay visible on the page. */
  function perform(action: () => Promise<void>, message: string) {
    void change(action, message).catch(() => {});
  }
  /** Opens a custom confirmation; no data changes until its Delete button is selected. */
  function confirm(request: Confirmation) {
    setFailure("");
    setConfirmation(request);
  }
  /** Keeps a failed delete dialog open so its error can be read or retried. */
  async function confirmDelete() {
    if (!confirmation || pending) return;
    try {
      await change(confirmation.action, confirmation.message);
      setConfirmation(null);
    } catch {
      /* change already displays the error. */
    }
  }
  /** Moves a complete module, including all of its content references. */
  function moveModule(sourceId: CourseModuleId, targetId: CourseModuleId) {
    if (!data || sameModuleId(sourceId, targetId)) return;
    const ids = data.modules.map((module) => module.id);
    const from = ids.findIndex((id) => sameModuleId(id, sourceId));
    const to = ids.findIndex((id) => sameModuleId(id, targetId));
    if (from < 0 || to < 0) return;
    const [id] = ids.splice(from, 1);
    ids.splice(to, 0, id);
    perform(
      () => reorderCourseModules(actor, courseId, ids),
      "Module order saved.",
    );
  }
  /** Shares the source across cards. Only the handle is draggable, so text remains selectable. */
  function startDrag(
    event: DragEvent<HTMLButtonElement>,
    source: LearningDrag,
  ) {
    if (pending || !canManage) return;
    queuedDrop.current = null;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", JSON.stringify(source));
    setDrag(source);
  }
  /** Applies a queued drop after native dragend, while the original handle still exists. */
  function finishDrag() {
    const action = queuedDrop.current;
    queuedDrop.current = null;
    setDrag(null);
    action?.();
  }
  /** Reorders any item locally; only lessons may move between modules owned by Module 3. */
  function dropItem(targetId: CourseModuleId, index: number) {
    if (!data || drag?.kind !== "item" || pending) return;
    const source = data.modules.find((module) =>
      sameModuleId(module.id, drag.moduleId),
    );
    if (!source) return;
    if (drag.reference.kind === "lesson") {
      const lessonId = drag.reference.lessonId;
      perform(
        () =>
          moveLessonToModule(
            actor,
            courseId,
            source.id,
            targetId,
            lessonId,
            index,
          ),
        sameModuleId(source.id, targetId)
          ? "Content order saved."
          : "Lesson moved to its new module.",
      );
    } else if (sameModuleId(source.id, targetId)) {
      const items = [...source.items];
      const from = items.findIndex(
        (item) => moduleItemKey(item) === moduleItemKey(drag.reference),
      );
      if (from < 0) return;
      const [item] = items.splice(from, 1);
      items.splice(Math.min(from < index ? index - 1 : index, items.length), 0, item);
      perform(
        () => reorderModuleItems(actor, courseId, source.id, items),
        "Content order saved.",
      );
    }
  }
  return (
    <main className="learning-page learning-course-page">
      <div className="learning-container">
        <nav aria-label="Course navigation">
          <Link className="learning-back" to={`/${role}/dashboard`}>
            ← Back to courses
          </Link>
        </nav>
        <header className="learning-page__header learning-course-hero">
          <div>
            <p className="learning-eyebrow">
              Course {courseId} · Learning content
            </p>
            <h1>{data?.courseTitle ?? "Course modules"}</h1>
            <p>
              {canManage
                ? "Build a clear path from the first lesson to the final practice."
                : "Your next discovery starts with a lesson."}
            </p>
          </div>
          <span className="learning-hero-symbol" aria-hidden="true">
            <LuLayers />
          </span>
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
        {failure && !confirmation && (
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
            <div className="learning-course-overview">
              <div>
                <LuLayers aria-hidden="true" />
                <strong>
                  {
                    data.modules.filter(
                      (module) =>
                        canManage ||
                        module.items.some(
                          (item) =>
                            item.kind !== "lesson" ||
                            data.lessons.some(
                              (record) => record.draft.id === item.lessonId,
                            ),
                        ),
                    ).length
                  }
                </strong>
                <span>Modules</span>
              </div>
              <div>
                <LuBookOpen aria-hidden="true" />
                <strong>{data.lessons.length}</strong>
                <span>{canManage ? "Lessons" : "Published lessons"}</span>
              </div>
              {canManage && (
                <p>
                  <LuArrowDownUp aria-hidden="true" />
                  Drag a module or lesson by its grip. Use arrow buttons or Move
                  for keyboard and touch.
                </p>
              )}
            </div>
            {canManage && (
              <section className="learning-create" aria-label="Create module">
                <div className="learning-create__heading">
                  <span>
                    <LuPlus aria-hidden="true" />
                  </span>
                  <div>
                    <h2>Add a module</h2>
                    <p>Give the next part of your course a home.</p>
                  </div>
                </div>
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
              {data.modules.map((module, index) => (
                <CourseModuleCard
                  key={module.id}
                  number={index + 1}
                  module={module}
                  content={data}
                  actor={actor}
                  canManage={canManage}
                  pending={pending}
                  first={index === 0}
                  last={index === data.modules.length - 1}
                  drag={drag}
                  onStartDrag={startDrag}
                  onEndDrag={finishDrag}
                  onDropModule={() => {
                    if (drag?.kind === "module") {
                      const sourceId = drag.moduleId;
                      queuedDrop.current = () =>
                        moveModule(sourceId, module.id);
                    }
                  }}
                  onDropItem={(position) => {
                    queuedDrop.current = () => dropItem(module.id, position);
                  }}
                  onMoveModule={(direction) =>
                    moveModule(module.id, data.modules[index + direction].id)
                  }
                  onRename={(name) =>
                    change(
                      () =>
                        renameCourseModule(actor, courseId, module.id, name),
                      "Module renamed.",
                    )
                  }
                  onDeleteModule={() =>
                    confirm({
                      title: "Delete this module?",
                      description: `“${module.name}” is empty and will be removed from this course.`,
                      label: "Delete module",
                      action: () =>
                        deleteCourseModule(actor, courseId, module.id),
                      message: "Module deleted.",
                    })
                  }
                  onDeleteLesson={(id, title) =>
                    confirm({
                      title: "Delete this lesson?",
                      description: `“${title}” and its saved draft and published version will be removed. This cannot be undone.`,
                      label: "Delete lesson",
                      action: () =>
                        deleteLesson(actor, courseId, module.id, id),
                      message: "Lesson deleted.",
                    })
                  }
                  onReorder={(items) =>
                    perform(
                      () =>
                        reorderModuleItems(actor, courseId, module.id, items),
                      "Content order saved.",
                    )
                  }
                  onTransfer={(id, target) =>
                    perform(
                      () =>
                        moveLessonToModule(
                          actor,
                          courseId,
                          module.id,
                          target,
                          id,
                        ),
                      "Lesson moved to its new module.",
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
      {confirmation && (
        <ConfirmationDialog
          title={confirmation.title}
          description={confirmation.description}
          confirmLabel={confirmation.label}
          pending={pending}
          error={failure}
          onCancel={() => {
            setConfirmation(null);
            setFailure("");
          }}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </main>
  );
}
