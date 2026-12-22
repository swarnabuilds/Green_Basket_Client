"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api-client";

/**
 * Loads data from an API and exposes loading/error/refetch helpers.
 *
 * `load` must be a stable function (for example created with `useCallback`)
 * so the request only runs again when `refetch()` or `refresh()` is called.
 *
 * - `refetch()` shows the loading state (used by "Try again" buttons).
 * - `refresh()` reloads quietly in the background (used after saving data).
 */
export function useAsyncData<T>(
  load: (signal: AbortSignal) => Promise<T>,
  fallbackError = "We could not load this information.",
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    load(controller.signal)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(getErrorMessage(err, fallbackError));
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [load, version, fallbackError]);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    setVersion((value) => value + 1);
  }, []);

  const refresh = useCallback(() => {
    setVersion((value) => value + 1);
  }, []);

  return { data, error, loading, refetch, refresh, setData };
}
