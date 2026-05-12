import { randomUUID } from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { jobRuns } from "@/db/schema";

export type JobRunStatus = "queued" | "running" | "success" | "degraded" | "failed";
export type JobRunTrigger = "manual_refresh" | "scheduled_refresh" | "manual_link" | "hypothesis_refresh";

function parseJson(value: string) {
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : {};
  } catch {
    return {};
  }
}

export async function createJobRun(input: {
  trigger: JobRunTrigger;
  sourceIds?: string[];
  metadata?: Record<string, unknown>;
}) {
  const id = randomUUID();

  await db.insert(jobRuns).values({
    id,
    trigger: input.trigger,
    status: "queued",
    sourceIdsJson: JSON.stringify(input.sourceIds ?? []),
    metadataJson: JSON.stringify(input.metadata ?? {}),
  });

  return id;
}

export async function markJobRunning(jobId: string) {
  const now = new Date().toISOString();

  await db
    .update(jobRuns)
    .set({
      status: "running",
      startedAt: now,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(jobRuns.id, jobId));
}

export async function finishJobRun(input: {
  jobId: string;
  status: JobRunStatus;
  itemsFound: number;
  itemsWritten: number;
  failureReason?: string;
  metadata?: Record<string, unknown>;
}) {
  await db
    .update(jobRuns)
    .set({
      status: input.status,
      finishedAt: new Date().toISOString(),
      itemsFound: input.itemsFound,
      itemsWritten: input.itemsWritten,
      failureReason: input.failureReason,
      metadataJson: JSON.stringify(input.metadata ?? {}),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(jobRuns.id, input.jobId));
}

export async function mergeJobRunMetadata(jobId: string, patch: Record<string, unknown>) {
  const row = await db.query.jobRuns.findFirst({ where: eq(jobRuns.id, jobId) });
  const metadata = row ? parseJson(row.metadataJson) : {};

  await db
    .update(jobRuns)
    .set({
      metadataJson: JSON.stringify({ ...metadata, ...patch }),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(jobRuns.id, jobId));
}

export async function listRecentJobRuns(limit = 20) {
  return db.select().from(jobRuns).orderBy(desc(jobRuns.createdAt)).limit(limit);
}
