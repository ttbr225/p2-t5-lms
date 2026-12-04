import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import type { Answers, Assessment, AssessmentResult } from './assessment';

interface Props {
  assessment: Assessment;
  result?: AssessmentResult;
  onSubmit: (answers: Answers) => Promise<AssessmentResult>;
}

export default function AssessmentForm({ assessment, result, onSubmit }: Props) {
  const formId = useId();
  const [answers, setAnswers] = useState<Answers>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<AssessmentResult>();
  const score = result ?? submitted;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError('');
    try {
      setSubmitted(await onSubmit(answers));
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
        {!score && <p>Select one answer per question. All questions are required.</p>}
      </header>
      {score ? (
        <section className="m4-card" role="status">
          <h2>Assessment submitted</h2>
          <p>Score: {score.earnedPoints} / {score.totalPoints} points</p>
        </section>
      ) : (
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
