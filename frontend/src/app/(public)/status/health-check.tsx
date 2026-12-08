"use client";
// Client component: the health check must run in the browser (to test CORS and
// cookies the way real calls will) and Retry needs an onClick handler and state.

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

import { ErrorState, LoadingState } from "@/components/states";
import { get } from "@/lib/api/client";
import { ApiError, getErrorMessage } from "@/lib/api/errors";

type HealthState =
  | { status: "loading" }
  | { status: "success"; data: unknown; checkedAt: string }
  | { status: "error"; error: unknown };

export function HealthCheck() {
  const [state, setState] = useState<HealthState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    get<unknown>("/health", { signal: controller.signal, cache: "no-store" })
      .then((data) =>
        setState({ status: "success", data, checkedAt: new Date().toISOString() }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", error });
      });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  if (state.status === "loading") {
    return <LoadingState label="Checking the API…" />;
  }

  if (state.status === "error") {
    const { error } = state;
    return (
      <div className="flex flex-col gap-3">
        <ErrorState
          title="API unavailable"
          message={getErrorMessage(error)}
          onRetry={retry}
        />
        {error instanceof ApiError ? (
          <p className="text-center font-mono text-xs text-muted-foreground">
            {error.code} · status {error.status}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <section className="rounded-xl border bg-card p-6">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="size-6 text-brand-emerald" aria-hidden />
        <h2 className="text-lg font-bold">API is reachable</h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Checked at {state.checkedAt}
      </p>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-muted p-4 font-mono text-sm">
        {JSON.stringify(state.data, null, 2) ?? "(empty response)"}
      </pre>
    </section>
  );
}
