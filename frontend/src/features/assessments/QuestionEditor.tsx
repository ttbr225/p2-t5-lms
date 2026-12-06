/** Creates a fresh question-bank entry, so editing never changes another assessment's question. */
import { useState } from "react";
import type { BankQuestion } from "./assessment";
import { addQuestion } from "./assessmentApi";
import { getLearningContentErrorMessage } from "../../utils/getLearningContentErrorMessage";
export default function QuestionEditor({
  course,
  initial,
  onSave,
  onCancel,
}: {
  course: number;
  initial?: BankQuestion;
  onSave: (q: BankQuestion) => void;
  onCancel: () => void;
}) {
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [options, setOptions] = useState(
    initial?.options.map((o) => o.label) ?? ["", ""],
  );
  const [correct, setCorrect] = useState(
    initial
      ? initial.options.findIndex((o) => o.id === initial.correctOptionId)
      : 0,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    setPending(true);
    setError("");
    try {
      onSave(
        await addQuestion(course, { prompt, options, correctIndex: correct }),
      );
    } catch (e) {
      setError(getLearningContentErrorMessage(e));
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="m4-card">
      <h2>{initial ? "Edit question copy" : "New question"}</h2>
      <label>
        Question
        <textarea
          maxLength={1000}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
      </label>
      <p>Select the correct answer using its circle.</p>
      <div className="question-options">
        {options.map((text, index) => (
          <div key={index} className="question-edit-option">
            <input
              type="radio"
              name="correct-option"
              aria-label={`Correct answer ${index + 1}`}
              checked={correct === index}
              onChange={() => setCorrect(index)}
            />
            <input
              aria-label={`Answer ${index + 1}`}
              value={text}
              maxLength={500}
              onChange={(e) =>
                setOptions(
                  options.map((v, i) => (i === index ? e.target.value : v)),
                )
              }
            />
            <button
              type="button"
              className="learning-button learning-button--danger"
              disabled={options.length <= 2 || pending}
              onClick={() => {
                setOptions(options.filter((_, i) => i !== index));
                setCorrect(
                  correct === index
                    ? 0
                    : correct > index
                      ? correct - 1
                      : correct,
                );
              }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <div className="assessment-actions">
        <button
          type="button"
          className="learning-button learning-button--secondary"
          disabled={options.length >= 8 || pending}
          onClick={() => setOptions([...options, ""])}
        >
          Add option
        </button>
        <button
          type="button"
          className="learning-button learning-button--danger"
          disabled={pending}
          onClick={onCancel}
        >
          Cancel question
        </button>
        <button
          type="button"
          className="learning-button learning-button--create"
          disabled={pending || !prompt.trim() || options.some((o) => !o.trim())}
          onClick={() => void save()}
        >
          {pending ? "Saving…" : "Save question"}
        </button>
      </div>
      {error && (
        <p role="alert" className="learning-error">
          {error}
        </p>
      )}
    </section>
  );
}
