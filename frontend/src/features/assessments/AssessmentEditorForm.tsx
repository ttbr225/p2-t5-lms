/** Assessment fields and question selection; saving returns to the course modules. */
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { courseModulesPath } from "../learningContent/learningContent";
import { saveAssessment } from "./assessmentApi";
import type { AssessmentSave, BankQuestion, EditorData } from "./assessment";
import QuestionEditor from "./QuestionEditor";
import { getLearningContentErrorMessage } from "../../utils/getLearningContentErrorMessage";
/** Converts the server date into the local time shown in browser controls. */
function localDate(value: string) {
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export default function AssessmentEditorForm({
  data,
  course,
  module,
  id,
}: {
  data: EditorData;
  course: number;
  module: string;
  id?: number;
}) {
  const navigate = useNavigate();
  const a = data.assessment;
  const [title, setTitle] = useState(a.title);
  const [description, setDescription] = useState(a.description ?? "");
  const [opens, setOpens] = useState(localDate(a.startAt));
  const [due, setDue] = useState(localDate(a.dueAt));
  const [limit, setLimit] = useState(a.timeLimitMinutes?.toString() ?? "");
  const [allowed, setAllowed] = useState(a.maxAttempts);
  const [ids, setIds] = useState(data.questionIds);
  const [bank, setBank] = useState(data.questionBank);
  const [question, setQuestion] = useState<BankQuestion | true | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const back = `${courseModulesPath(course)}?view=edit`;
  async function save() {
    setPending(true);
    setError("");
    try {
      const input: AssessmentSave = {
        title,
        description,
        startAt: new Date(opens).toISOString(),
        dueAt: new Date(due).toISOString(),
        timeLimitMinutes: limit ? Number(limit) : null,
        maxAttempts: allowed,
        questionIds: ids,
        version: a.version,
      };
      await saveAssessment(course, module, id, input);
      navigate(back, { state: { savedMessage: "Assessment saved." } });
    } catch (e) {
      setError(getLearningContentErrorMessage(e));
    } finally {
      setPending(false);
    }
  }
  function added(q: BankQuestion) {
    setBank((old) => [...old, q]);
    setIds((old) =>
      typeof question === "object" && question
        ? old.map((x) => (x === question.id ? q.id : x))
        : [...old, q.id],
    );
    setQuestion(null);
  }
  function reorder(index: number, direction: number) {
    setIds((old) => {
      const next = [...old];
      const [v] = next.splice(index, 1);
      next.splice(index + direction, 0, v);
      return next;
    });
  }
  return (
    <>
      <p className="learning-eyebrow">{data.moduleName}</p>
      <h1>{id ? "Edit assessment" : "Create assessment"}</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={pending}>
          <section className="m4-card assessment-fields">
            <label className="full">
              Assessment name
              <input
                required
                maxLength={255}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="full">
              Description
              <textarea
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label>
              Opens on
              <input
                type="datetime-local"
                required
                value={opens}
                onChange={(e) => setOpens(e.target.value)}
              />
            </label>
            <label>
              Due by
              <input
                type="datetime-local"
                required
                value={due}
                min={opens}
                onChange={(e) => setDue(e.target.value)}
              />
            </label>
            <label>
              Time limit
              <select
                value={limit ? "limited" : "none"}
                onChange={(e) =>
                  setLimit(e.target.value === "none" ? "" : "30")
                }
              >
                <option value="none">None</option>
                <option value="limited">Set a time limit</option>
              </select>
              {limit && (
                <input
                  type="number"
                  aria-label="Time limit in minutes"
                  min={1}
                  step={1}
                  required
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                />
              )}
            </label>
            <label>
              Attempts per student
              <input
                type="number"
                required
                min={1}
                step={1}
                value={allowed}
                onChange={(e) => setAllowed(Number(e.target.value))}
              />
            </label>
          </section>
          <section className="m4-card">
            <h2>Selected questions ({ids.length})</h2>
            <ol>
              {ids.map((qid, index) => {
                const q = bank.find((x) => x.id === qid);
                return (
                  <li key={qid}>
                    <p>
                      <strong>
                        {index + 1}. {q?.prompt}
                      </strong>
                    </p>
                    <div className="assessment-actions">
                      <button
                        type="button"
                        className="learning-button learning-button--secondary"
                        disabled={!index}
                        onClick={() => reorder(index, -1)}
                      >
                        ↑ Up
                      </button>
                      <button
                        type="button"
                        className="learning-button learning-button--secondary"
                        disabled={index === ids.length - 1}
                        onClick={() => reorder(index, 1)}
                      >
                        ↓ Down
                      </button>
                      <button
                        type="button"
                        className="learning-button learning-button--secondary"
                        onClick={() => q && setQuestion(q)}
                      >
                        Edit question
                      </button>
                      <button
                        type="button"
                        className="learning-button learning-button--danger"
                        onClick={() => setIds(ids.filter((x) => x !== qid))}
                      >
                        Remove question
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
            <button
              type="button"
              className="learning-button learning-button--create"
              onClick={() => setQuestion(true)}
            >
              New question
            </button>
            <h2>Question bank</h2>
            <div className="assessment-bank">
              {bank.map((q) => (
                <label key={q.id}>
                  <input
                    type="checkbox"
                    checked={ids.includes(q.id)}
                    onChange={(e) =>
                      setIds(
                        e.target.checked
                          ? [...ids, q.id]
                          : ids.filter((x) => x !== q.id),
                      )
                    }
                  />
                  {q.prompt}
                </label>
              ))}
            </div>
          </section>
          {error && (
            <p role="alert" className="learning-error">
              {error}
            </p>
          )}
          <div className="assessment-actions">
            <Link className="learning-button learning-button--danger" to={back}>
              Cancel
            </Link>
            <button
              className="learning-button learning-button--create"
              disabled={!ids.length || !!question}
            >
              {pending ? "Saving…" : "Save assessment"}
            </button>
          </div>
        </fieldset>
      </form>
      {question && (
        <QuestionEditor
          key={question === true ? "new" : question.id}
          course={course}
          initial={question === true ? undefined : question}
          onSave={added}
          onCancel={() => setQuestion(null)}
        />
      )}
    </>
  );
}
