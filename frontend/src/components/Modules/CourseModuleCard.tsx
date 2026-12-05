/** @file Groups ordered lesson/assessment links beneath one module name. */
import { useState } from "react";
import { Link } from "react-router";
import type { DragEvent } from "react";
import type {
  CourseModule,
  CourseModuleItem,
} from "../../interfaces/Modules/CourseModule";
import type {
  CourseContent,
  LearningActor,
} from "../../features/learningContent/learningContent";
import {
  lessonEditorPath,
  lessonViewPath,
  moduleItemKey,
} from "../../features/learningContent/learningContent";
import ModuleNameForm from "./ModuleNameForm";
import ModuleContentRow from "./ModuleContentRow";
type Props = {
  module: CourseModule;
  content: CourseContent;
  actor: LearningActor;
  canManage: boolean;
  pending: boolean;
  onRename: (name: string) => Promise<void>;
  onDeleteModule: () => void;
  onDeleteLesson: (id: string, title: string) => void;
  onReorder: (items: CourseModuleItem[]) => void;
};
type ContentRow = {
  reference: CourseModuleItem;
  title: string;
  href?: string;
  editHref?: string;
  status: string;
};
/** Owns drag state for this module so a drop cannot accidentally move content across modules. */
export default function CourseModuleCard({
  module,
  content,
  actor,
  canManage,
  pending,
  onRename,
  onDeleteModule,
  onDeleteLesson,
  onReorder,
}: Props) {
  const [renaming, setRenaming] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const rows = module.items.flatMap<ContentRow>((reference) => {
    if (reference.kind === "lesson") {
      const record = content.lessons.find(
        (record) => record.draft.id === reference.lessonId,
      );
      if (!record)
        return canManage
          ? [
              {
                reference,
                title: "Unavailable lesson",
                href: undefined,
                editHref: undefined,
                status: "",
              },
            ]
          : [];
      const lesson = canManage ? record.draft : record.published;
      if (!lesson) return [];
      return [
        {
          reference,
          title: lesson.name,
          href: lessonViewPath(actor.role, module.courseId, lesson.id),
          editHref: canManage
            ? lessonEditorPath(
                actor.role,
                module.courseId,
                module.id,
                lesson.id,
              )
            : undefined,
          status: canManage
            ? record.published
              ? JSON.stringify(record.draft) ===
                JSON.stringify(record.published)
                ? "Published"
                : "Draft changes"
              : "Draft"
            : "",
        },
      ];
    }
    const external = content.externalItems.find(
      (item) => moduleItemKey(item.reference) === moduleItemKey(reference),
    );
    return [
      {
        reference,
        title: external?.title ?? `Unavailable ${reference.kind}`,
        href: external?.href,
        editHref: undefined,
        status: "",
      },
    ];
  });
  /** Reorders the complete list, preserving external references in their chosen positions. */
  function move(key: string, targetKey: string) {
    const items = [...module.items];
    const from = items.findIndex((item) => moduleItemKey(item) === key);
    const to = items.findIndex((item) => moduleItemKey(item) === targetKey);
    if (from < 0 || to < 0 || from === to) return;
    const [item] = items.splice(from, 1);
    items.splice(to, 0, item);
    onReorder(items);
  }
  /** Starts a same-module drag with a text payload understood by native browser dragging. */
  function startDrag(event: DragEvent<HTMLButtonElement>, key: string) {
    setDragged(key);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", key);
  }
  if (!canManage && !rows.length) return null;
  return (
    <section className="learning-module" aria-label={`Module ${module.name}`}>
      <header className="learning-module__header">
        {renaming ? (
          <ModuleNameForm
            initialName={module.name}
            label="Module name"
            submitLabel="Save name"
            onSubmit={async (name) => {
              await onRename(name);
              setRenaming(false);
            }}
            onCancel={() => setRenaming(false)}
          />
        ) : (
          <h2>{module.name}</h2>
        )}
        {canManage && !renaming && (
          <div className="learning-module__actions">
            <Link
              className="learning-button learning-button--secondary"
              to={lessonEditorPath(actor.role, module.courseId, module.id)}
            >
              Add lesson
            </Link>
            <button
              type="button"
              className="learning-text-button"
              disabled={pending}
              onClick={() => setRenaming(true)}
            >
              Rename
            </button>
            <button
              type="button"
              className="learning-text-button"
              disabled={pending || module.items.length > 0}
              title={
                module.items.length
                  ? "Remove all module content before deleting this module"
                  : "Delete empty module"
              }
              onClick={onDeleteModule}
            >
              Delete module
            </button>
          </div>
        )}
      </header>
      {rows.length ? (
        <ol className="learning-module__items">
          {rows.map((row, index) => {
            const key = moduleItemKey(row.reference);
            return (
              <li
                key={key}
                className={over === key ? "is-drop-target" : ""}
                onDragOver={(event) => {
                  if (dragged && !pending) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    setOver(key);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragged && !pending) move(dragged, key);
                  setDragged(null);
                  setOver(null);
                }}
              >
                <ModuleContentRow
                  {...row}
                  kind={row.reference.kind}
                  canManage={canManage}
                  disabled={pending}
                  first={index === 0}
                  last={index === rows.length - 1}
                  onMove={(direction) =>
                    move(key, moduleItemKey(rows[index + direction].reference))
                  }
                  onDelete={
                    canManage && row.reference.kind === "lesson" && row.editHref
                      ? () =>
                          onDeleteLesson(
                            row.reference.kind === "lesson"
                              ? row.reference.lessonId
                              : "",
                            row.title,
                          )
                      : undefined
                  }
                  onDragStart={(event) => startDrag(event, key)}
                  onDragEnd={() => {
                    setDragged(null);
                    setOver(null);
                  }}
                />
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="learning-empty">
          This module is empty. Add its first lesson to get started.
        </p>
      )}
    </section>
  );
}
