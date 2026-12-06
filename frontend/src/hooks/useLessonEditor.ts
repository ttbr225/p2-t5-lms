/** @file Loads one authorized draft without mixing it with another route or account. */
import { useEffect, useState } from "react";
import { useAuth } from "./useAuth";
import { getLessonEditor } from "../api/lessonEditorApi";
import type { LessonEditorResponse } from "../interfaces/Lessons/LessonEditorResponse";
import { getLearningContentErrorMessage } from "../utils/getLearningContentErrorMessage";

/** A missing lessonId means a new lesson, so no existing-draft request is made. */
export function useLessonEditor(courseId: number, lessonId: string | undefined) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.userId;
  const key = `${userId}:${user?.role}:${courseId}:${lessonId}`;
  const [result, setResult] = useState<{ key: string; data?: LessonEditorResponse; error?: string }>();
  useEffect(() => {
    if (authLoading || !userId || !lessonId || !Number.isInteger(courseId) || courseId < 1) return;
    const request = new AbortController();
    getLessonEditor(courseId, lessonId, request.signal)
      .then((data) => { if (!request.signal.aborted) setResult({ key, data }); })
      .catch((error: unknown) => {
        if (!request.signal.aborted) setResult({ key, error: getLearningContentErrorMessage(error) });
      });
    return () => request.abort();
  }, [authLoading, userId, courseId, lessonId, key]);
  const current = result?.key === key ? result : undefined;
  return { data: current?.data, error: current?.error,
    loading: authLoading || (!!userId && !!lessonId && !current) };
}
