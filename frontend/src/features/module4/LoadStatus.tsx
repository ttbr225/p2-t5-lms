import { Link } from 'react-router';
import { Module4SignInRequired } from './module4Service';

export default function LoadStatus({ error }: {
  error?: Error;
}) {
  if (error instanceof Module4SignInRequired) {
    return <p role="alert">{error.message} <Link to="/login">Sign in</Link></p>;
  }
  return error ? <p role="alert">{error.message}</p> : <p role="status">Loading…</p>;
}
