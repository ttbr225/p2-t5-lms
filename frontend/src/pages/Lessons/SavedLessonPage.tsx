/** @file Resolves a saved lesson inside its course before displaying the lesson page. */
import { useMemo } from "react";
import { Link, useParams } from "react-router";
import type { Role } from "../../types";
import { getLearningDemoActor } from "../../features/learningContent/demoActor";
import {
  canManageCourse,
  courseModulesPath,
  lessonEditorPath,
} from "../../features/learningContent/learningContent";
import { useCourseContent } from "../../features/learningContent/useCourseContent";
import LessonPage from "./LessonPage";
import "../../styles/Modules/CourseModules.css";

/** Gives students only the published copy; managers can inspect their current draft. */
export default function SavedLessonPage({ role }: { role: Role }) {
  const { courseId: rawId, lessonId } = useParams();
  const courseId = Number(rawId);
  const actor = useMemo(() => getLearningDemoActor(role), [role]);
  const { data, error } = useCourseContent(actor, courseId);
  const record = data?.lessons.find((record) => record.draft.id === lessonId);
  const backTo = courseModulesPath(role, courseId);
  if (error || (data && !record))
    return (
      <main className="learning-page">
        <p role="alert">{error ?? "This lesson is not available."}</p>
        <Link to={backTo}>Back to course modules</Link>
      </main>
    );
  if (!record) return <p role="status">Loading lesson…</p>;
  return (
    <>
      {canManageCourse(actor, courseId) && (
        <aside className="learning-manager-bar">
          Teacher/admin preview of the current draft.{" "}
          <Link
            to={lessonEditorPath(
              role,
              courseId,
              record.draft.moduleId,
              record.draft.id,
            )}
          >
            Edit lesson
          </Link>
        </aside>
      )}
      <LessonPage
        lesson={record.draft}
        backTo={backTo}
        backLabel="Back to course modules"
      />
    </>
  );
}
