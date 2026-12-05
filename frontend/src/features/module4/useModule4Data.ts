import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { setModule4Credentials } from './module4Credentials';

export function useModule4Data<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();

  useEffect(() => {
    let active = true;
    load()
      .then((value) => { if (active) setData(value); })
      .catch((failure: Error) => { if (active) setError(failure); });
    return () => { active = false; };
  }, [load]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setModule4Credentials(String(fields.get('email')), String(fields.get('password')));
    form.reset();
    setError(undefined);
    try {
      setData(await load());
    } catch (failure) {
      setError(failure instanceof Error ? failure : new Error('Unable to load courses.'));
    }
  }

  return { data, error, setData, signIn };
}
