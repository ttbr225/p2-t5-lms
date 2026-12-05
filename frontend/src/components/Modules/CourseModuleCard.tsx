/** @file Displays one module and coordinates its drop targets with the course page. */
import { useState } from "react";
import { Link } from "react-router";
import {
  LuArrowDown,
  LuArrowUp,
  LuGripVertical,
  LuPlus,
  LuPencil,
  LuTrash2,
  LuLayers,
} from "react-icons/lu";
import type { DragEvent } from "react";
import type {
  CourseModule,
  CourseModuleId,
  CourseModuleItem,
} from "../../interfaces/Modules/CourseModule";
import type {
  CourseContent,
  LearningActor,
  LearningDrag,
} from "../../features/learningContent/learningContent";
import {
  lessonEditorPath,
  lessonViewPath,
  moduleItemKey,
  sameModuleId,
} from "../../features/learningContent/learningContent";
import ModuleNameForm from "./ModuleNameForm";
import ModuleContentRow from "./ModuleContentRow";
type Props = {
  module: CourseModule;
  number: number;
  content: CourseContent;
  actor: LearningActor;
  canManage: boolean;
  pending: boolean;
  first: boolean;
  last: boolean;
  drag: LearningDrag | null;
  onStartDrag: (
    event: DragEvent<HTMLButtonElement>,
    drag: LearningDrag,
  ) => void;
  onEndDrag: () => void;
  onDropModule: () => void;
  onDropItem: (index: number) => void;
  onMoveModule: (direction: -1 | 1) => void;
  onRename: (name: string) => Promise<void>;
  onDeleteModule: () => void;
  onDeleteLesson: (id: string, title: string) => void;
  onReorder: (items: CourseModuleItem[]) => void;
  onTransfer: (lessonId: string, target: CourseModuleId) => void;
};
type ContentRow = {
  reference: CourseModuleItem;
  title: string;
  href?: string;
  editHref?: string;
  status: string;
};
/** Uses shared course drag state so lessons can cross module boundaries without copying content. */
export default function CourseModuleCard({
  module,
  number,
  content,
  actor,
  canManage,
  pending,
  first,
  last,
  drag,
  onStartDrag,
  onEndDrag,
  onDropModule,
  onDropItem,
  onMoveModule,
  onRename,
  onDeleteModule,
  onDeleteLesson,
  onReorder,
  onTransfer,
}: Props) {
  const [renaming, setRenaming] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  const rows = module.items.flatMap<ContentRow>((reference) => {
    if (reference.kind === "lesson") {
      const record = content.lessons.find(
        (record) => record.draft.id === reference.lessonId,
      );
      if (!record)
        return canManage
          ? [{ reference, title: "Unavailable lesson", status: "" }]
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
        status: "",
      },
    ];
  });
  const acceptsItem =
    canManage &&
    !pending &&
    drag?.kind === "item" &&
    (sameModuleId(drag.moduleId, module.id) ||
      drag.reference.kind === "lesson");
  const destinations = content.modules.filter(
    (other) => !sameModuleId(other.id, module.id),
  );
  /** Keeps the keyboard up/down action within its current module. */
  function move(key: string, targetKey: string) {
    const items = [...module.items];
    const from = items.findIndex((item) => moduleItemKey(item) === key);
    const to = items.findIndex((item) => moduleItemKey(item) === targetKey);
    if (from < 0 || to < 0 || from === to) return;
    const [item] = items.splice(from, 1);
    items.splice(to, 0, item);
    onReorder(items);
  }
  /** Handles a drop on the header or empty area; a row handles its own precise position. */
  function drop(event: DragEvent<HTMLElement>) {
    if (!canManage || pending || !drag) return;
    event.preventDefault();
    event.stopPropagation();
    if (drag.kind === "module") onDropModule();
    else if (acceptsItem) onDropItem(module.items.length);
    setOver(null);
  }
  if (!canManage && !rows.length) return null;
  return (
    <section
      className={`learning-module ${over === "module" && drag ? "is-module-target" : ""} ${drag?.kind === "module" && sameModuleId(drag.moduleId, module.id) ? "is-dragging-module" : ""}`}
      aria-label={`Module ${module.name}`}
      onDragOver={(event) => {
        if (canManage && !pending && (drag?.kind === "module" || acceptsItem)) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setOver("module");
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setOver(null);
      }}
      onDrop={drop}
    >
      <header className="learning-module__header">
        <div className="learning-module__identity">
          {canManage ? (
            <button
              type="button"
              className="learning-drag-handle learning-module__grip"
              draggable={!pending}
              disabled={pending}
              aria-label={`Drag module ${module.name} to reorder`}
              onDragStart={(event) => {
                event.stopPropagation();
                onStartDrag(event, { kind: "module", moduleId: module.id });
              }}
              onDragEnd={() => {
                setOver(null);
                onEndDrag();
              }}
            >
              <LuGripVertical aria-hidden="true" />
            </button>
          ) : (
            <span className="learning-module__symbol">
              <LuLayers aria-hidden="true" />
            </span>
          )}
          <div className="learning-module__name">
            <p className="learning-module__number">
              Module {String(number).padStart(2, "0")}
            </p>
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
          </div>
        </div>
        {canManage && !renaming && (
          <div className="learning-module__actions">
            <div className="learning-module__order">
              <button
                type="button"
                className="learning-order-button"
                disabled={pending || first}
                aria-label={`Move module ${module.name} up`}
                onClick={() => onMoveModule(-1)}
              >
                <LuArrowUp />
              </button>
              <button
                type="button"
                className="learning-order-button"
                disabled={pending || last}
                aria-label={`Move module ${module.name} down`}
                onClick={() => onMoveModule(1)}
              >
                <LuArrowDown />
              </button>
            </div>
            <div className="learning-module__action-buttons">
              <Link
                className="learning-button learning-button--create learning-button--small learning-button--module-action"
                to={lessonEditorPath(actor.role, module.courseId, module.id)}
              >
                <LuPlus aria-hidden="true" />
                Add lesson
              </Link>
              <button
                type="button"
                className="learning-button learning-button--create learning-button--small learning-button--module-action"
                disabled={pending}
                title="Assignment creation will be connected after the team changes are merged."
              >
                <LuPlus aria-hidden="true" />
                Add assignment
              </button>
              <button
                type="button"
                className="learning-button learning-button--secondary learning-button--small learning-button--module-action"
                disabled={pending}
                onClick={() => setRenaming(true)}
              >
                <LuPencil aria-hidden="true" />
                Rename
              </button>
              <button
                type="button"
                className="learning-button learning-button--danger learning-button--small learning-button--module-action"
                disabled={pending || module.items.length > 0}
                title={
                  module.items.length
                    ? "Remove all module content before deleting this module"
                    : "Delete empty module"
                }
                onClick={onDeleteModule}
              >
                <LuTrash2 aria-hidden="true" />
                Delete module
              </button>
            </div>
          </div>
        )}
      </header>
      {rows.length ? (
        <ol className="learning-module__items">
          {rows.map((row, index) => {
            const key = moduleItemKey(row.reference);
            const lessonId =
              row.reference.kind === "lesson"
                ? row.reference.lessonId
                : undefined;
            return (
              <li
                key={key}
                className={over === key && drag ? "is-drop-target" : ""}
                onDragOver={(event) => {
                  if (acceptsItem) {
                    event.preventDefault();
                    event.stopPropagation();
                    event.dataTransfer.dropEffect = "move";
                    setOver(key);
                  }
                }}
                onDrop={(event) => {
                  if (acceptsItem) {
                    event.preventDefault();
                    event.stopPropagation();
                    onDropItem(
                      module.items.findIndex(
                        (item) => moduleItemKey(item) === key,
                      ),
                    );
                    setOver(null);
                  }
                }}
              >
                <ModuleContentRow
                  {...row}
                  kind={row.reference.kind}
                  canManage={canManage}
                  disabled={pending}
                  first={index === 0}
                  last={index === rows.length - 1}
                  destinations={lessonId ? destinations : []}
                  onTransfer={(target) => {
                    if (lessonId) onTransfer(lessonId, target);
                  }}
                  onMove={(direction) =>
                    move(key, moduleItemKey(rows[index + direction].reference))
                  }
                  onDelete={
                    canManage && lessonId && row.editHref
                      ? () => onDeleteLesson(lessonId, row.title)
                      : undefined
                  }
                  onDragStart={(event) => {
                    event.stopPropagation();
                    onStartDrag(event, {
                      kind: "item",
                      moduleId: module.id,
                      reference: row.reference,
                    });
                  }}
                  onDragEnd={() => {
                    setOver(null);
                    onEndDrag();
                  }}
                />
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="learning-empty">
          {canManage
            ? "Drop a lesson here, or add your first lesson."
            : "No published lessons yet."}
        </p>
      )}
      {canManage && rows.length > 0 && (
        <div
          className={`learning-module__drop-area ${acceptsItem && over === "module" ? "is-active" : ""}`}
          aria-label={`Drop a lesson at the end of ${module.name}`}
        ></div>
      )}
    </section>
  );
}
