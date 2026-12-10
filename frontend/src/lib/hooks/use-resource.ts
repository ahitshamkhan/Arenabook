"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Resource<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: unknown };

/**
 * Loads data in the browser and tracks loading / success / error.
 * `key` re-runs the load when it changes (e.g. an id). `reload()` shows the
 * loading state again; `refresh()` re-fetches quietly, keeping current data
 * on screen; `setData()` replaces the data after a mutation.
 */
export function useResource<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<Resource<T>>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const loadRef = useRef(load);

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    let cancelled = false;
    loadRef.current().then(
      (data) => !cancelled && setState({ status: "success", data }),
      (error: unknown) =>
        !cancelled &&
        // A failed quiet refresh keeps showing the data we already have.
        setState((prev) => (prev.status === "success" && version > 0 ? prev : { status: "error", error })),
    );
    return () => {
      cancelled = true;
    };
  }, [key, version]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setVersion((v) => v + 1);
  }, []);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((data: T) => setState({ status: "success", data }), []);

  return { state, reload, refresh, setData };
}
