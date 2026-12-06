import { useEffect, useState } from 'react';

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

  return { data, error, setData };
}
