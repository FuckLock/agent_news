import {
  createJobRun,
  finishJobRun,
  markJobRunning,
} from "@/server/repositories/job-repository";
import { refreshHypothesisTracking } from "@/server/services/hypothesis-tracking-service";
import { refreshDueReviewNotifications } from "@/server/services/notification-service";

export async function runRefreshHypothesesJob() {
  const jobId = await createJobRun({
    trigger: "hypothesis_refresh",
    metadata: { scope: "hypotheses" },
  });
  await markJobRunning(jobId);

  try {
    const tracking = await refreshHypothesisTracking();
    const due = await refreshDueReviewNotifications();
    const itemsWritten = tracking.evidenceWritten + tracking.tasksUpdated + due.dueReviewNotifications;

    await finishJobRun({
      jobId,
      status: "success",
      itemsFound: tracking.matchedEvents,
      itemsWritten,
      metadata: { due, tracking },
    });

    return { jobId, status: "success", ...tracking, ...due };
  } catch (error: unknown) {
    const failureReason = error instanceof Error ? error.message : "假设跟踪刷新失败。";
    await finishJobRun({
      jobId,
      status: "failed",
      itemsFound: 0,
      itemsWritten: 0,
      failureReason,
    });
    throw error;
  }
}
