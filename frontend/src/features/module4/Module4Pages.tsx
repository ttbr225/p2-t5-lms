import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import AssessmentForm from './AssessmentForm';
import { assessmentPath, assessmentsPath } from './assessment';
import { setModule4Credentials } from './module4Credentials';
import { enroll, loadModule4, Module4SignInRequired, submitAssessment } from './module4Service';
import './module4.css';

type Module4Data = Awaited<ReturnType<typeof loadModule4>>;

function useModule4() {
  const [data, setData] = useState<Module4Data>();
  const [error, setError] = useState<Error>();

  useEffect(() => {
    let active = true;
    loadModule4()
      .then((value) => { if (active) setData(value); })
      .catch((failure: Error) => { if (active) setError(failure); });
    return () => { active = false; };
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setModule4Credentials(String(fields.get('email')), String(fields.get('password')));
    form.reset();
    setError(undefined);
    try {
      setData(await loadModule4());
    } catch (failure) {
      setError(failure instanceof Error ? failure : new Error('Unable to load courses.'));
    }
  }

  return { data, error, setData, signIn };
}

function LoadStatus({ error, signIn }: {
  error?: Error;
  signIn: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  if (error instanceof Module4SignInRequired) {
    return (
      <form className="m4-card m4-sign-in" onSubmit={signIn}>
        <p role="status">{error.message}</p>
        <label>Student email <input name="email" type="email" autoComplete="username" required /></label>
        <label>Password <input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn btn-dark">Sign in</button>
      </form>
    );
  }
  return error ? <p role="alert">{error.message}</p> : <p role="status">Loading…</p>;
}

export function EnrollmentPage() {
  const { data, error, setData, signIn } = useModule4();
  const [query] = useSearchParams();
  const courseId = query.get('course');
  const [pending, setPending] = useState<number>();
  const [message, setMessage] = useState('');
  const [enrollmentError, setEnrollmentError] = useState('');

  async function handleEnroll(id: number, title: string) {
    setPending(id);
    setMessage('');
    setEnrollmentError('');
    try {
      await enroll(id);
      setData(await loadModule4());
      setMessage(`You are enrolled in ${title}.`);
    } catch (failure) {
      setEnrollmentError(failure instanceof Error ? failure.message : 'Enrollment failed. Try again.');
    } finally {
      setPending(undefined);
    }
  }

  const courses = data?.courses.filter((course) => courseId === null
    ? course.isActive || data.courseIds.includes(course.id)
    : String(course.id) === courseId);
  return (
    <section className="m4-page">
      <h1>Enrollment</h1>
      {courseId !== null && <Link to="/dashboard/enrollment">Browse all courses</Link>}
      {message && <p role="status">{message}</p>}
      {enrollmentError && <p role="alert">{enrollmentError}</p>}
      {!data || !courses ? <LoadStatus error={error} signIn={signIn} /> : (
        <ul className="m4-list">
          {courses.map((course) => {
            const enrolled = data.courseIds.includes(course.id);
            return (
              <li className="m4-card m4-row" key={course.id}>
                <div>
                  <h2>{course.title}</h2>
                  <p>{course.instructor} · {course.lessons} lessons</p>
                </div>

                <div className="m4-course-actions">
                  <Link
                    className="btn btn-outline"
                    to={`/dashboard/enrollment/${course.id}`}
                    aria-label={`Course Details for ${course.title}`}
                  >
                    Course Details
                  </Link>

                  {enrolled ? (
                    <Link to={`${assessmentsPath}?course=${course.id}`}>
                      Enrolled · Assessments
                    </Link>
                  ) : (
                    <button
                      className="btn btn-dark"
                      disabled={!course.isActive || pending !== undefined}
                      onClick={() => void handleEnroll(course.id, course.title)}
                    >
                      {pending === course.id
                        ? 'Enrolling…'
                        : course.isActive
                          ? 'Enroll'
                          : 'Enrollment closed'}
                        </button>
                )}
              </div>
            </li>
            );
          })}
          {courses.length === 0 && <li>No courses available.</li>}
        </ul>
      )}
    </section>
  );
}

export function CourseDetailsPage() {
  const { courseId } = useParams();
  const { data, error, signIn } = useModule4();
  const course = data?.courses.find(
    (item) => String(item.id) === courseId,
  );

  return (
    <section className="m4-page">
      <Link to="/dashboard/enrollment">Back to enrollment</Link>

      {!data ? (
        <LoadStatus error={error} signIn={signIn} />
      ) : !course ? (
        <h1>Course not found</h1>
      ) : (
        <article className="m4-card m4-course-details">
          <h1>{course.title}</h1>
          <p>
            {course.description?.trim() ||
              'A course description is not available yet.'}
          </p>
          <dl>
            <div><dt>Category</dt><dd>{course.category}</dd></div>
            <div><dt>Instructor</dt><dd>{course.instructor}</dd></div>
            <div><dt>Lessons</dt><dd>{course.lessons}</dd></div>
            <div><dt>Estimated duration</dt><dd>{course.durationHours} hours</dd></div>
          </dl>
        </article>
      )}
    </section>
  );
}

export function AssessmentsPage() {
  const { data, error, signIn } = useModule4();
  const [query] = useSearchParams();
  const courseId = query.get('course');
  const assessments = data?.assessments.filter((item) => courseId === null || String(item.courseId) === courseId);
  return (
    <section className="m4-page">
      <h1>Assessments</h1>
      {courseId !== null && <Link to={assessmentsPath}>Show all assessments</Link>}
      {!data || !assessments ? <LoadStatus error={error} signIn={signIn} /> : (
        <ul className="m4-list">
          {assessments.map((item) => {
            const course = data.courses.find((entry) => entry.id === item.courseId);
            const score = data.results[item.id];
            const enrolled = data.courseIds.includes(item.courseId);
            return (
              <li className="m4-card m4-row" key={item.id}>
                <div>
                  <h2>{item.title}</h2>
                  <p>{course?.title} · {item.questions.length} questions</p>
                  {score && <p>Score: {score.earnedPoints} / {score.totalPoints} points</p>}
                </div>
                {enrolled
                  ? <Link className="btn btn-dark" to={assessmentPath(item.id)}>{score ? 'View result' : 'Start assessment'}</Link>
                  : <Link to={`/dashboard/enrollment?course=${item.courseId}`}>Enroll to start</Link>}
              </li>
            );
          })}
          {assessments.length === 0 && <li>No assessments available for this course.</li>}
        </ul>
      )}
    </section>
  );
}

export function AssessmentPage() {
  const { assessmentId } = useParams();
  const { data, error, signIn } = useModule4();
  const assessment = data?.assessments.find((item) => String(item.id) === assessmentId);
  return (
    <section className="m4-page">
      <Link to={assessmentsPath}>Back to assessments</Link>
      {!data ? <LoadStatus error={error} signIn={signIn} /> : !assessment ? (
        <h1>Assessment not found</h1>
      ) : data.courseIds.includes(assessment.courseId) ? (
        <AssessmentForm
          key={assessment.id}
          assessment={assessment}
          result={data.results[assessment.id]}
          onSubmit={(answers) => submitAssessment(assessment.id, answers)}
        />
      ) : (
        <>
          <h1>{assessment.title}</h1>
          <p>Enroll in the course to take this assessment.</p>
          <Link to={`/dashboard/enrollment?course=${assessment.courseId}`}>Go to enrollment</Link>
        </>
      )}
    </section>
  );
}
