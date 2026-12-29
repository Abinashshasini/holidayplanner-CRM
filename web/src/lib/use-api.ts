"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

type Result<T> = { path: string; data?: T; error?: string };

export type ApiState<T> = {
  data?: T;
  error?: string;
  loading: boolean;
  reload: () => void;
};

// Loads data when the page opens or the path changes. A null path loads nothing.
export function useApi<T>(path: string | null): ApiState<T> {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result<T>>();

  useEffect(() => {
    if (path === null) return;
    // If the filter changes quickly, a slow old answer must not replace the new one
    let isCurrent = true;
    api<T>(path).then(
      (data) => isCurrent && setResult({ path, data }),
      (err: Error) => isCurrent && setResult({ path, error: err.message }),
    );
    return () => {
      isCurrent = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  // While a new filter loads, the old rows stay on screen
  return {
    data: result?.data,
    error: result?.error,
    loading: path !== null && result?.path !== path,
    reload,
  };
}
