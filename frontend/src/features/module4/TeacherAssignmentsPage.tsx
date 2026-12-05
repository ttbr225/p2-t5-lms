import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { formatAssessmentScore } from './assessment';
import type { AssessmentAttempt } from './assessment';
import LoadStatus from './LoadStatus';
import { module4Request } from './module4Service';
import { useModule4Data } from './useModule4Data';
import './module4.css';

const api = '/api/v1/module4/teacher';
const page = '/teacher/dashboard/assignments';

interface Course { id: number; title: string }
interface Assignment {
  id: number;
  courseId: number;
  title: string;
  moduleId: string;
  startAt: string | null;
  dueAt: string | null;
}
interface Overview { courses: Course[]; assignments: Assignment[] }
interface Question { id: string; prompt: string; options: string[]; correctOptionId: string }
interface Student { id: number; name: string; attempts: AssessmentAttempt[] }

async function getOverview(): Promise<Overview> {
  return (await module4Request(api)).json();
}

function field(form: FormData, name: string) {
  return String(form.get(name) ?? '');
}

function message(error: unknown) {
  return error instanceof Error ? error.message : 'The request failed.';
}

function CourseAssignmentForm({ course, onCreated }: {
  course: Course;
  onCreated: (assignment: Assignment) => void;
}) {
  const path = `${api}/courses/${course.id}/questions`;
  const loadBank = useCallback(async (): Promise<Question[]> => (await module4Request(path)).json(), [path]);
  const bank = useModule4Data(loadBank);
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function createQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setPending(true);
    setError('');
    setNotice('');
    try {
      await module4Request(path, {
        prompt: field(values, 'prompt'),
        options: ['a', 'b', 'c', 'd'].map((name) => field(values, name)),
        correctIndex: Number(field(values, 'correctIndex')),
      });
      form.reset();
      bank.setData(await loadBank());
      setNotice('Question added to the bank.');
    } catch (failure) {
      setError(message(failure));
    } finally {
      setPending(false);
    }
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const start = new Date(field(values, 'startAt'));
    const due = new Date(field(values, 'dueAt'));
    if (!(start < due)) {
      setError('The due date must be after the start date.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const response = await module4Request(`${api}/assignments`, {
        courseId: course.id, title: field(values, 'title'), description: field(values, 'description'),
        moduleId: field(values, 'moduleId'), startAt: start.toISOString(), dueAt: due.toISOString(),
        questionIds: selected,
      });
      onCreated(await response.json() as Assignment);
      setSelected([]);
      form.reset();
      setNotice('Assignment published.');
    } catch (failure) {
      setError(message(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <form className="m4-card m4-teacher-form" onSubmit={createQuestion}>
        <h2>Add a question to the bank</h2>
        <label>Question <textarea name="prompt" required maxLength={1000} /></label>
        {['a', 'b', 'c', 'd'].map((key) => (
          <label key={key}>Option {key.toUpperCase()} <input name={key} required maxLength={500} /></label>
        ))}
        <label>Correct option
          <select name="correctIndex">
            {['A', 'B', 'C', 'D'].map((letter, index) => <option value={index} key={letter}>{letter}</option>)}
          </select>
        </label>
        <button className="btn btn-dark" disabled={pending || !bank.data}>Add question</button>
      </form>
      <form className="m4-card m4-teacher-form" onSubmit={publish}>
        <h2>Create assignment</h2>
        <label>Title <input name="title" maxLength={255} required /></label>
        <label>Description <textarea name="description" maxLength={1000} /></label>
        <label>Module ID <input name="moduleId" maxLength={100} required /></label>
        <label>Starts (local time) <input name="startAt" type="datetime-local" required /></label>
        <label>Due (local time) <input name="dueAt" type="datetime-local" required /></label>
        <fieldset>
          <legend>Select questions from the bank</legend>
          {!bank.data
            ? <p role={bank.error ? "alert" : "status"}>{bank.error?.message ?? "Loading questions…"}</p>
            : bank.data.length === 0 ? <p>No questions for this course yet.</p>
              : bank.data.map((question) => (
                <div key={question.id}>
                  <label className="m4-bank-choice">
                    <input type="checkbox" checked={selected.includes(question.id)}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setSelected((ids) => checked ? [...ids, question.id] : ids.filter((id) => id !== question.id));
                      }} />
                    {question.prompt}
                  </label>
                  <details>
                    <summary>Answer choices</summary>
                    <ul>
                      {question.options.map((option, index) => (
                        <li key={option}>
                          {option}{String(index + 1) === question.correctOptionId ? ' (correct)' : ''}
                        </li>
                      ))}
                    </ul>
                  </details>
                </div>
              ))}
        </fieldset>
        <button className="btn btn-dark" disabled={pending || !selected.length}>Publish assignment</button>
      </form>
    </>
  );
}

export function TeacherAssignmentsPage() {
  const { data, error, signIn, setData } = useModule4Data(getOverview);
  const [courseId, setCourseId] = useState('');
  const course = data?.courses.find((item) => String(item.id) === courseId) ?? data?.courses[0];

  return (
    <section className="m4-page">
      <h1>Teacher assignments</h1>
      {!data ? <LoadStatus error={error} signIn={signIn} /> : (
        <>
          <h2>Assignments</h2>
          <ul className="m4-list">
            {data.assignments.map((assignment) => <li key={assignment.id}>
              <Link to={`${page}/${assignment.id}`}>{assignment.title}</Link>
              {assignment.dueAt && <> · Due {new Date(assignment.dueAt).toLocaleString()}</>}
            </li>)}
            {data.assignments.length === 0 && <li>No assignments yet.</li>}
          </ul>
          {course ? (
            <>
              <label>Course <select value={course.id} onChange={(event) => setCourseId(event.target.value)}>
                {data.courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select></label>
              <CourseAssignmentForm key={course.id} course={course} onCreated={(assignment) => {
                setData((previous) => previous && ({ ...previous, assignments: [...previous.assignments, assignment] }));
              }} />
            </>
          ) : <p>You have no courses assigned to you.</p>}
        </>
      )}
    </section>
  );
}

export function TeacherAssignmentRoster() {
  const { assignmentId } = useParams();
  const path = `${api}/assignments/${assignmentId}`;
  const loadRoster = useCallback(async (): Promise<Student[]> => (await module4Request(`${path}/students`)).json(), [path]);
  const { data, error, signIn, setData } = useModule4Data(loadRoster);
  const [notice, setNotice] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [pending, setPending] = useState(false);

  async function feedback(event: FormEvent<HTMLFormElement>, studentId: number, attemptId: string) {
    event.preventDefault();
    if (pending) return;
    const values = new FormData(event.currentTarget);
    setPending(true);
    setNotice('');
    setUpdateError('');
    try {
      await module4Request(`${path}/feedback`, { studentId, attemptId, feedback: field(values, 'feedback') });
      setData(await loadRoster());
      setNotice('Feedback saved.');
    } catch (failure) {
      setUpdateError(message(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="m4-page">
      <Link to={page}>Back to teacher assignments</Link>
      <h1>Assignment completion</h1>
      {notice && <p role="status">{notice}</p>}
      {updateError && <p role="alert">{updateError}</p>}
      {!data ? <LoadStatus error={error} signIn={signIn} /> : (
        <ul className="m4-list">
          {data.map((student) => <li className="m4-card" key={student.id}>
            <h2>{student.name}</h2>
            <p>{student.attempts.length ? 'Completed' : 'Not completed'}</p>
            {student.attempts.map((attempt, index) => (
              <form className="m4-teacher-form" key={attempt.attemptId}
                onSubmit={(event) => void feedback(event, student.id, attempt.attemptId)}>
                <p>Attempt {index + 1}: {formatAssessmentScore(attempt)}</p>
                <label>Feedback <textarea name="feedback" required maxLength={2000} defaultValue={attempt.feedback} /></label>
                <button className="btn btn-dark" disabled={pending}>Save feedback</button>
              </form>
            ))}
          </li>)}
          {data.length === 0 && <li>No students are enrolled.</li>}
        </ul>
      )}
    </section>
  );
}
