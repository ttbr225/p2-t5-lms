import type { FormEvent } from 'react';
import { Module4SignInRequired } from './module4Service';

export default function LoadStatus({ error, signIn }: {
  error?: Error;
  signIn: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  if (error instanceof Module4SignInRequired) {
    return (
      <form className="m4-card m4-sign-in" onSubmit={signIn}>
        <p role="status">{error.message}</p>
        <label>Email <input name="email" type="email" autoComplete="username" required /></label>
        <label>Password <input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn btn-dark">Sign in</button>
      </form>
    );
  }
  return error ? <p role="alert">{error.message}</p> : <p role="status">Loading…</p>;
}
