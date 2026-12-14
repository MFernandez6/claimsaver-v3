import type { BriefMetric } from "./live-brief-data";

export type LiveBriefSnapshot =
  | { status: "idle" | "loading" | "error" }
  | { status: "ready"; metrics: readonly BriefMetric[]; checkedAt: Date };

/** One read-only snapshot for an open HQ, independent of which view is displayed. */
export function createLiveBriefSession(load: (signal: AbortSignal) => Promise<BriefMetric[]>, now = () => new Date()) {
  let snapshot: LiveBriefSnapshot = { status: "idle" };
  let request: AbortController | null = null;
  const listeners = new Set<() => void>();

  function publish(next: LiveBriefSnapshot) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  async function refresh(mode: "always" | "if-idle" = "always") {
    if (request || (mode === "if-idle" && snapshot.status !== "idle")) return;
    const active = new AbortController();
    request = active;
    publish({ status: "loading" });

    try {
      const metrics = await load(active.signal);
      if (request === active) publish({ status: "ready", metrics, checkedAt: now() });
    } catch {
      if (request === active) publish({ status: "error" });
    } finally {
      if (request === active) request = null;
    }
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    refresh,
    cancel() {
      if (!request) return;
      const active = request;
      request = null;
      active.abort();
      publish({ status: "idle" });
    },
  };
}
