import { NextResponse } from "next/server";
import { migrate } from "@/db/migrate";
import { ensureSchedulerStarted } from "@/server/jobs/scheduler";
import { listRecentJobRuns } from "@/server/repositories/job-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseJson(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return undefined;
  }
}

export async function GET() {
  migrate();
  ensureSchedulerStarted();
  const jobs = await listRecentJobRuns();

  return NextResponse.json({
    jobs: jobs.map((job) => ({
      id: job.id,
      trigger: job.trigger,
      status: job.status,
      sourceIds: parseJson(job.sourceIdsJson),
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      itemsFound: job.itemsFound,
      itemsWritten: job.itemsWritten,
      failureReason: job.failureReason,
      metadata: parseJson(job.metadataJson),
      nextRefreshHint: "scheduler checks enabled sources every 60 seconds while the app is running",
    })),
  });
}
