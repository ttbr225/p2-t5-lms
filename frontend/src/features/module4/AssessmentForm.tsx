import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { assessmentPath, formatAssessmentScore } from './assessment';
import { Link } from 'react-router';
import type { Answers, Assessment, AssessmentAttempt, AssessmentResult } from './assessment';

interface Props {
  assessment: Assessment;
  result?: AssessmentResult;
  attempts?: AssessmentAttempt[];
  blocked?: string | null;
  allowRetake?: boolean;
  resultsOnly?: boolean;
  attemptsRemaining?: number;
  onSubmit: (answers: Answers, attemptId: string) => Promise<AssessmentResult>;
}

export default function AssessmentForm({ assessment, result, attempts, blocked, allowRetake, resultsOnly, attemptsRemaining, onSubmit }: Props) {
  const formId = useId();
  const [answers, setAnswers] = useState<Answers>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<AssessmentResult>();
  const [attemptId, setAttemptId] = useState(() => crypto.randomUUID());
  const score = submitted ?? result;
  const showForm = !submitted && !blocked && !resultsOnly && (!result || allowRetake);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !showForm) return;
    setPending(true);
    setError('');
    try {
      setSubmitted(await onSubmit(answers, attemptId));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Submission failed. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="m4-form">
      <header className="m4-card m4-form-header">
        <h1>{assessment.title}</h1>
        <p>{assessment.description}</p>
        {showForm && <p>Select one answer per question. All questions are required.</p>}
        {attemptsRemaining !== undefined && <p>{attemptsRemaining} of 3 course attempts remaining</p>}
      </header>
      {score && (
        <section className="m4-card" role="status">
          <h2>{submitted ? 'Assessment submitted' : 'Latest score'}</h2>
          <p>Score: {formatAssessmentScore(score)}</p>
          {!!attempts?.length && <ol>
            {attempts.map((attempt, index) => <li key={attempt.attemptId}>
              Attempt {index + 1}: {formatAssessmentScore(attempt)}
              {attempt.feedback && <p>Teacher feedback: {attempt.feedback}</p>}
            </li>)}
          </ol>}
          {(submitted || resultsOnly) && allowRetake && !blocked && attemptsRemaining !== 0 &&
            <Link to={assessmentPath(assessment.id)} onClick={() => {
              setSubmitted(undefined);
              setAnswers({});
              setAttemptId(crypto.randomUUID());
            }}>Start another attempt</Link>}
        </section>
      )}
      {blocked && <p role="status">{blocked}</p>}
      {showForm && (
        <form onSubmit={handleSubmit}>
          {assessment.questions.map((question, index) => (
            <div className="m4-card" key={question.id}>
              <fieldset disabled={pending}>
                <legend>{index + 1}. {question.prompt}</legend>
                {question.options.map((option) => (
                  <label className="m4-option" key={option.id}>
                    <input
                      type="radio"
                      name={`${formId}-${question.id}`}
                      value={option.id}
                      required
                      checked={answers[question.id] === option.id}
                      onChange={() => setAnswers((previous) => ({ ...previous, [question.id]: option.id }))}
                    />
                    {option.label}
                  </label>
                ))}
              </fieldset>
            </div>
          ))}
          {error && <p role="alert">{error}</p>}
          <button className="btn btn-dark" disabled={pending}>
            {pending ? 'Submitting…' : 'Submit assessment'}
          </button>
        </form>
      )}
    </div>
  );
}
