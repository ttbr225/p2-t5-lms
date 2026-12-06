/** Saves the current account's private lesson completion; no student/user ID is sent by the browser. */
import { useState } from "react";
import { LuCircleCheck } from "react-icons/lu";
import { completeLesson } from "../../features/assessments/assessmentApi";
import { getLearningContentErrorMessage } from "../../utils/getLearningContentErrorMessage";
export default function LessonCompletionControl({
  course,
  lesson,
  initial,
  taught = false,
}: {
  course: number;
  lesson: string;
  initial: boolean;
  taught?: boolean;
}) {
  const [done, setDone] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function toggle() {
    setPending(true);
    setError("");
    try {
      await completeLesson(course, lesson, !done);
      setDone(!done);
    } catch (e) {
      setError(getLearningContentErrorMessage(e));
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <button
        type="button"
        className={`learning-button learning-button--${done ? "secondary" : "create"}`}
        aria-pressed={done}
        disabled={pending}
        onClick={() => void toggle()}
      >
        {done && <LuCircleCheck aria-hidden="true" />}
        {pending
          ? "Saving…"
          : done
            ? taught
              ? "Marked as taught"
              : "Lesson completed"
            : taught
              ? "Mark as taught"
              : "Mark lesson complete"}
      </button>
      {error && (
        <p role="alert" className="learning-error">
          {error}
        </p>
      )}
    </div>
  );
}
