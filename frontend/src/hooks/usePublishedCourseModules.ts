/** @file Loads course links in published or permission-checked editing mode. */
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./useAuth";
import { getPublishedCourseModules } from "../api/lessonContentApi";
import type { CourseModulesResponse } from "../interfaces/Modules/CourseModulesResponse";
import { getLearningContentErrorMessage } from "../utils/getLearningContentErrorMessage";

/** Keeps the heading stable during mode changes without reusing another account's data. */
export function usePublishedCourseModules(courseId: number, editing = false) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.userId;
  const scope = `${userId}:${user?.role}:${courseId}`;
  const [revision, setRevision] = useState(0);
  const key = `${scope}:${editing}:${revision}`;
  const refresh = useCallback(() => setRevision((current) => current + 1), []);
  const validCourse = Number.isInteger(courseId) && courseId > 0;
  const [result, setResult] = useState<{
    scope: string; key: string; data?: CourseModulesResponse; error?: string;
  }>();
  useEffect(() => {
    if (authLoading || !userId || !validCourse) return;
    const request = new AbortController();
    getPublishedCourseModules(courseId, request.signal, editing)
      .then((data) => { if (!request.signal.aborted) setResult({ scope, key, data }); })
      .catch((error: unknown) => {
        if (!request.signal.aborted) setResult({ scope, key, error: getLearningContentErrorMessage(error) });
      });
    return () => request.abort();
  }, [authLoading, userId, courseId, validCourse, editing, key, scope]);
  const current = result?.key === key ? result : undefined;
  return {
    refresh,
    data: current?.data ?? (result?.scope === scope ? result.data : undefined),
    error: validCourse ? current?.error : "Choose a valid course.",
    loading: authLoading || (!!userId && validCourse && !current),
  };
}
