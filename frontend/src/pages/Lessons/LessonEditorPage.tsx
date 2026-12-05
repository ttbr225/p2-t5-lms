/** @file Loads a lesson/module and checks course ownership before mounting its editor. */
import { useMemo } from "react";
import { Link, useLocation, useParams } from "react-router";
import type { Role } from "../../types";
import type { Lesson } from "../../interfaces/Lessons/Lesson";
import { getLearningDemoActor } from "../../features/learningContent/demoActor";
import {
  canManageCourse,
  courseModulesPath,
  sameModuleId,
} from "../../features/learningContent/learningContent";
import { useCourseContent } from "../../features/learningContent/useCourseContent";
import LessonEditorForm from "../../components/Lessons/Editor/LessonEditorForm";

/** Mounts a fresh form for each lesson route so one draft cannot leak into another lesson. */
export default function LessonEditorPage({ role }: { role: Role }) {
  const { courseId: rawId, moduleId, lessonId } = useParams();
  const courseId = Number(rawId);
  const actor = useMemo(() => getLearningDemoActor(role), [role]);
  const location = useLocation();
  const { data, error } = useCourseContent(actor, courseId, location.pathname);
  const blankLesson = useMemo<Lesson>(
    () => ({
      id: crypto.randomUUID(),
      moduleId: moduleId ?? "",
      name: "",
      learningObjectives: [""],
      description: { type: "doc", content: [{ type: "paragraph" }] },
    }),
    [moduleId],
  );
  const module = data?.modules.find((module) =>
    sameModuleId(module.id, moduleId ?? ""),
  );
  const record = data?.lessons.find(
    (record) =>
      record.draft.id === lessonId &&
      sameModuleId(record.draft.moduleId, moduleId ?? ""),
  );
  const failure = !canManageCourse(actor, courseId)
    ? "You cannot edit lessons in this course."
    : (error ??
      (data && !module
        ? "Module not found."
        : data && lessonId && !record
          ? "Lesson not found in this module."
          : undefined));
  if (failure)
    return (
      <main className="learning-page">
        <p role="alert">{failure}</p>
        <Link to={courseModulesPath(role, courseId)}>
          Back to course modules
        </Link>
      </main>
    );
  if (!data || !module) return <p role="status">Loading lesson editor…</p>;
  return (
    <LessonEditorForm
      key={`${location.pathname}:${role}`}
      initialLesson={record?.draft ?? { ...blankLesson, moduleId: module.id }}
      isNew={!lessonId}
      courseId={courseId}
      actor={actor}
      moduleName={module.name}
      initialNotice={location.state?.savedMessage}
    />
  );
}
