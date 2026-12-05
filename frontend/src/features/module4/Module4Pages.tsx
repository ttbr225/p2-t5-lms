import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import AssessmentForm from './AssessmentForm';
import { assessmentPath, assessmentsPath, assessmentWindow, formatAssessmentScore } from './assessment';
import type { Assessment } from './assessment';
import LoadStatus from './LoadStatus';
import { useModule4Data } from './useModule4Data';
import { enroll, loadModule4, submitAssessment } from './module4Service';
import './module4.css';

export function EnrollmentPage() {
  const { data, error, setData, signIn } = useModule4Data(loadModule4);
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
  const { data, error, signIn } = useModule4Data(loadModule4);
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

function useAssessmentClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function blockReason(assessment: Assessment,
                     data: Awaited<ReturnType<typeof loadModule4>>, now: number) {
  return assessmentWindow(assessment, now) ?? (data.courseAttemptLimit
    && (data.courseAttemptsUsed?.[assessment.courseId] ?? 0) >= data.courseAttemptLimit
    ? 'All course attempts used' : null);
}

export function AssessmentsPage() {
  const { data, error, signIn } = useModule4Data(loadModule4);
  const [query] = useSearchParams();
  const courseId = query.get('course');
  const now = useAssessmentClock();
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
            const blocked = blockReason(item, data, now);
            return (
              <li className="m4-card m4-row" key={item.id}>
                <div>
                  <h2>{item.title}</h2>
                  <p>{course?.title} · {item.questions.length} questions</p>
                  {item.startAt && item.dueAt && <p>{new Date(item.startAt).toLocaleString()} – {new Date(item.dueAt).toLocaleString()}</p>}
                  {score && <p>Latest score: {formatAssessmentScore(score)}</p>}
                </div>
                {enrolled ? (
                  <div className="m4-course-actions">
                    {blocked
                      ? <button className="btn btn-outline" disabled>{blocked}</button>
                      : !score || data.courseAttemptLimit
                        ? <Link className="btn btn-dark" to={assessmentPath(item.id)}>{score ? 'Retake' : 'Start assessment'}</Link>
                        : null}
                    {score && <Link to={`${assessmentPath(item.id)}?results=1`}>View results</Link>}
                  </div>
                ) : <Link to={`/dashboard/enrollment?course=${item.courseId}`}>Enroll to start</Link>}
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
  const { data, error, signIn, setData } = useModule4Data(loadModule4);
  const [query] = useSearchParams();
  const now = useAssessmentClock();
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
          attempts={data.attempts?.[assessment.id]}
          blocked={blockReason(assessment, data, now)}
          allowRetake={Boolean(data.courseAttemptLimit)}
          resultsOnly={query.has('results')}
          attemptsRemaining={data.courseAttemptLimit
            ? Math.max(0, data.courseAttemptLimit - (data.courseAttemptsUsed?.[assessment.courseId] ?? 0))
            : undefined}
          onSubmit={async (answers, attemptId) => {
            const result = await submitAssessment(assessment.id, answers, attemptId);
            void loadModule4().then(setData).catch(() => {});
            return result;
          }}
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
