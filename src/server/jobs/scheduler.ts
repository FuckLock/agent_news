import { runScheduledSourceRefresh } from "@/server/jobs/source-refresh-job";

const SCHEDULER_INTERVAL_MS = 60_000;

let started = false;
let running = false;

export function ensureSchedulerStarted() {
  if (started) {
    return;
  }

  started = true;
  setInterval(() => {
    if (running) {
      return;
    }

    running = true;
    runScheduledSourceRefresh()
      .catch((error: unknown) => {
        console.error("Scheduled source refresh failed", error);
      })
      .finally(() => {
        running = false;
      });
  }, SCHEDULER_INTERVAL_MS);
}
