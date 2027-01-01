"use client";

import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "./api-client";

export function useApiResource<T>(load: (() => Promise<T>) | null) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    revision: number;
    data: T | null;
    error: string;
  } | null>(null);
  const reload = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    if (!load) return;
    let active = true;
    void Promise.resolve()
      .then(load)
      .then(
        (data) => {
          if (active) setResult({ load, revision, data, error: "" });
        },
        (error: unknown) => {
          if (active) setResult({ load, revision, data: null, error: apiErrorMessage(error) });
        },
      );
    return () => {
      active = false;
    };
  }, [load, revision]);

  const current = result?.load === load ? result : null;
  const settled = current?.revision === revision;
  return {
    data: current?.data ?? null,
    error: settled ? current.error : "",
    loading: !!load && !settled,
    reload,
  };
}
