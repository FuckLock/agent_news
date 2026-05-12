import { randomUUID } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { validationTasks } from "@/db/schema";
import type {
  ValidationEvidenceType,
  ValidationTaskDraft,
  ValidationTaskStatus,
  ValidationTaskView,
} from "@/lib/validation-task-types";

type ValidationTaskRow = typeof validationTasks.$inferSelect;

export type CreateValidationTaskInput = ValidationTaskDraft & {
  createdFrom: string;
  hypothesisId?: string | null;
  insightCardId?: string | null;
  opportunityCandidateId?: string | null;
  priority?: number;
  sourceBoundary: ValidationTaskView["sourceBoundary"];
  status?: ValidationTaskStatus;
};

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function toTask(row: ValidationTaskRow): ValidationTaskView {
  return {
    id: row.id,
    opportunityCandidateId: row.opportunityCandidateId,
    insightCardId: row.insightCardId,
    hypothesisId: row.hypothesisId,
    evidenceId: row.evidenceId,
    title: row.title,
    status: row.status as ValidationTaskStatus,
    evidenceType: row.evidenceType as ValidationEvidenceType,
    targetSources: parseJson(row.targetSourcesJson, []),
    queryAction: row.queryAction,
    completionCriteria: row.completionCriteria,
    dueAt: row.dueAt,
    reviewAt: row.reviewAt,
    resultSummary: row.resultSummary,
    resultEvidence: parseJson(row.resultEvidenceJson, []),
    sourceBoundary: row.sourceBoundary as ValidationTaskView["sourceBoundary"],
    priority: row.priority,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function createValidationTask(input: CreateValidationTaskInput) {
  const id = randomUUID();
  await db.insert(validationTasks).values({
    id,
    completionCriteria: input.completionCriteria,
    createdFrom: input.createdFrom,
    dueAt: input.reviewAt,
    evidenceType: input.evidenceType,
    hypothesisId: input.hypothesisId ?? null,
    insightCardId: input.insightCardId ?? null,
    opportunityCandidateId: input.opportunityCandidateId ?? null,
    priority: input.priority ?? 3,
    queryAction: input.queryAction,
    reviewAt: input.reviewAt,
    sourceBoundary: input.sourceBoundary,
    status: input.status ?? "pending",
    targetSourcesJson: JSON.stringify(input.targetSources),
    title: input.title,
  });

  return getValidationTask(id);
}

export async function getValidationTask(id: string) {
  const row = await db.query.validationTasks.findFirst({
    where: eq(validationTasks.id, id),
  });
  return row ? toTask(row) : undefined;
}

export async function listValidationTasks(input: {
  hypothesisId?: string;
  insightCardId?: string;
  opportunityCandidateId?: string;
  status?: ValidationTaskStatus;
} = {}) {
  const filters = [
    input.hypothesisId ? eq(validationTasks.hypothesisId, input.hypothesisId) : undefined,
    input.insightCardId ? eq(validationTasks.insightCardId, input.insightCardId) : undefined,
    input.opportunityCandidateId ? eq(validationTasks.opportunityCandidateId, input.opportunityCandidateId) : undefined,
    input.status ? eq(validationTasks.status, input.status) : undefined,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));

  const rows = filters.length > 0
    ? await db
        .select()
        .from(validationTasks)
        .where(and(...filters))
        .orderBy(desc(validationTasks.createdAt))
        .limit(100)
    : await db.select().from(validationTasks).orderBy(desc(validationTasks.createdAt)).limit(100);

  return rows.map(toTask);
}

export async function updateValidationTask(input: {
  evidenceId?: string | null;
  hypothesisId?: string | null;
  id: string;
  resultEvidence?: string[];
  resultSummary?: string | null;
  status: ValidationTaskStatus;
}) {
  await db
    .update(validationTasks)
    .set({
      resultEvidenceJson: JSON.stringify(input.resultEvidence ?? []),
      resultSummary: input.resultSummary ?? null,
      ...(input.evidenceId !== undefined ? { evidenceId: input.evidenceId } : {}),
      ...(input.hypothesisId !== undefined ? { hypothesisId: input.hypothesisId } : {}),
      status: input.status,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(validationTasks.id, input.id));

  return getValidationTask(input.id);
}

export async function assignValidationTasksToHypothesis(input: {
  hypothesisId: string;
  insightCardId: string;
}) {
  await db
    .update(validationTasks)
    .set({
      hypothesisId: input.hypothesisId,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(validationTasks.insightCardId, input.insightCardId));
}
