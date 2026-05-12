import { randomUUID } from "node:crypto";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { hypotheses, insightCards, reviewLogs, validationMetrics } from "@/db/schema";
import { assignValidationTasksToHypothesis } from "@/server/repositories/validation-task-repository";
import {
  hypothesisStatuses,
  type HypothesisStatus,
  type HypothesisView,
  type ReviewLogView,
  type ValidationMetricView,
} from "@/lib/hypothesis-types";
import type { Cycle, Confidence } from "@/lib/design-tokens";
import type { InsightCardView } from "@/lib/insight-card-types";

type HypothesisRow = typeof hypotheses.$inferSelect;
type InsightCardRow = typeof insightCards.$inferSelect;
type ReviewLogRow = typeof reviewLogs.$inferSelect;
type ValidationMetricRow = typeof validationMetrics.$inferSelect;

function parseJson(value: string, fallback: unknown) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return fallback;
  }
}

function stringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function safeStatus(value: string | null | undefined): HypothesisStatus {
  return hypothesisStatuses.includes(value as HypothesisStatus)
    ? value as HypothesisStatus
    : "observing";
}

function safeCycle(value: string): Cycle {
  return value === "now" ||
    value === "oneToThree" ||
    value === "threeToTwelve" ||
    value === "long"
    ? value
    : "long";
}

function safeConfidence(value: string): Confidence {
  return value === "low" || value === "medium" || value === "high" ? value : "low";
}

function defaultReviewAt(cycle: Cycle) {
  const date = new Date();
  const days = cycle === "now" ? 14 : cycle === "oneToThree" ? 30 : cycle === "threeToTwelve" ? 90 : 180;
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function cardToView(row: InsightCardRow): InsightCardView {
  return {
    id: row.id,
    opportunityCandidateId: row.opportunityCandidateId,
    eventClusterId: row.eventClusterId,
    manualRawItemId: row.manualRawItemId,
    title: row.title,
    summaryZh: row.summaryZh,
    sensitiveSignals: parseJson(row.sensitiveSignalsJson, []) as InsightCardView["sensitiveSignals"],
    opportunityTypes: parseJson(row.opportunityTypesJson, []) as InsightCardView["opportunityTypes"],
    impactObjects: parseJson(row.impactObjectsJson, []) as string[],
    facts: parseJson(row.factsJson, []) as InsightCardView["facts"],
    inferences: parseJson(row.inferencesJson, []) as InsightCardView["inferences"],
    hypotheses: parseJson(row.hypothesesJson, []) as InsightCardView["hypotheses"],
    valuePath: parseJson(row.valuePathJson, undefined) as InsightCardView["valuePath"],
    scoreBreakdown: parseJson(row.scoreBreakdownJson, undefined) as InsightCardView["scoreBreakdown"],
    sourceTrace: parseJson(row.sourceTraceJson, []) as InsightCardView["sourceTrace"],
    evidenceMatrix: parseJson(row.evidenceMatrixJson, []) as InsightCardView["evidenceMatrix"],
    nextValidationActions: parseJson(row.nextValidationActionsJson, []) as InsightCardView["nextValidationActions"],
    counterEvidence: parseJson(row.counterEvidenceJson, []) as InsightCardView["counterEvidence"],
    validationTaskDrafts: parseJson(row.validationTaskDraftsJson, []) as InsightCardView["validationTaskDrafts"],
    risks: parseJson(row.risksJson, []) as string[],
    confidence: safeConfidence(row.confidence),
    cycle: safeCycle(row.cycle),
    cycleRationale: row.cycleRationale,
    evidenceGap: parseJson(row.evidenceGapJson, {}) as InsightCardView["evidenceGap"],
    researchQuestions: parseJson(row.researchQuestionsJson, []) as string[],
    sourceLinks: parseJson(row.sourceLinksJson, []) as InsightCardView["sourceLinks"],
    generationStatus: row.generationStatus as InsightCardView["generationStatus"],
    model: row.model,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function metricToView(row: ValidationMetricRow): ValidationMetricView {
  return {
    id: row.id,
    label: row.label,
    metricType: row.metricType,
    target: recordValue(parseJson(row.targetJson, {})),
  };
}

function reviewToView(row: ReviewLogRow): ReviewLogView {
  return {
    id: row.id,
    previousStatus: row.previousStatus ? safeStatus(row.previousStatus) : null,
    nextStatus: safeStatus(row.nextStatus),
    note: row.note,
    createdAt: row.createdAt,
  };
}

function hydrateHypothesis(input: {
  cardsById: Map<string, InsightCardRow>;
  metricsByHypothesis: Map<string, ValidationMetricRow[]>;
  reviewsByHypothesis: Map<string, ReviewLogRow[]>;
  row: HypothesisRow;
}): HypothesisView {
  const cardRow = input.row.insightCardId ? input.cardsById.get(input.row.insightCardId) : undefined;
  const card = cardRow ? cardToView(cardRow) : undefined;

  return {
    id: input.row.id,
    insightCardId: input.row.insightCardId,
    thesis: input.row.thesis,
    status: safeStatus(input.row.status),
    relatedAssets: stringArray(parseJson(input.row.relatedAssetsJson, [])),
    triggers: stringArray(parseJson(input.row.triggersJson, [])),
    risks: stringArray(parseJson(input.row.risksJson, [])),
    reviewAt: input.row.reviewAt,
    lastEvidenceChangeAt: input.row.lastEvidenceChangeAt,
    createdAt: input.row.createdAt,
    updatedAt: input.row.updatedAt,
    cycle: card?.cycle ?? "long",
    confidence: card?.confidence ?? "low",
    summaryZh: card?.summaryZh,
    metrics: (input.metricsByHypothesis.get(input.row.id) ?? []).map(metricToView),
    reviews: (input.reviewsByHypothesis.get(input.row.id) ?? []).map(reviewToView),
    card,
  };
}

async function hydrateRows(rows: HypothesisRow[]) {
  const hypothesisIds = rows.map((row) => row.id);
  const cardIds = rows.map((row) => row.insightCardId).filter((id): id is string => Boolean(id));
  const [cards, metrics, reviews] = await Promise.all([
    cardIds.length > 0 ? db.select().from(insightCards).where(inArray(insightCards.id, cardIds)) : [],
    hypothesisIds.length > 0
      ? db.select().from(validationMetrics).where(inArray(validationMetrics.hypothesisId, hypothesisIds))
      : [],
    hypothesisIds.length > 0
      ? db.select().from(reviewLogs).where(inArray(reviewLogs.hypothesisId, hypothesisIds)).orderBy(desc(reviewLogs.createdAt))
      : [],
  ]);
  const metricsByHypothesis = new Map<string, ValidationMetricRow[]>();
  const reviewsByHypothesis = new Map<string, ReviewLogRow[]>();

  for (const metric of metrics) {
    metricsByHypothesis.set(metric.hypothesisId, [...metricsByHypothesis.get(metric.hypothesisId) ?? [], metric]);
  }
  for (const review of reviews) {
    reviewsByHypothesis.set(review.hypothesisId, [...reviewsByHypothesis.get(review.hypothesisId) ?? [], review]);
  }

  return rows.map((row) => hydrateHypothesis({
    cardsById: new Map(cards.map((card) => [card.id, card])),
    metricsByHypothesis,
    reviewsByHypothesis,
    row,
  }));
}

export async function listHypotheses() {
  const rows = await db.select().from(hypotheses).orderBy(desc(hypotheses.updatedAt));
  return hydrateRows(rows);
}

export async function getHypothesis(id: string) {
  const row = await db.query.hypotheses.findFirst({ where: eq(hypotheses.id, id) });
  const hydrated = row ? await hydrateRows([row]) : [];
  return hydrated[0];
}

export async function findHypothesisIdByInsightCardId(insightCardId: string) {
  const row = await db.query.hypotheses.findFirst({
    where: eq(hypotheses.insightCardId, insightCardId),
  });

  return row?.id;
}

export async function createHypothesisFromCard(input: {
  insightCardId: string;
  reviewAt?: string;
  thesis?: string;
}) {
  const card = await db.query.insightCards.findFirst({
    where: eq(insightCards.id, input.insightCardId),
  });
  if (!card) {
    throw new Error("Insight card not found.");
  }

  const existing = await db.query.hypotheses.findFirst({
    where: eq(hypotheses.insightCardId, card.id),
  });
  if (existing) {
    await assignValidationTasksToHypothesis({
      hypothesisId: existing.id,
      insightCardId: card.id,
    });
    return getHypothesis(existing.id);
  }

  const cardView = cardToView(card);
  const firstHypothesis = cardView.hypotheses[0];
  const thesis = input.thesis?.trim() || firstHypothesis?.thesis || cardView.summaryZh;
  const triggers = firstHypothesis?.validationSignals ?? cardView.researchQuestions;
  const id = randomUUID();

  await db.insert(hypotheses).values({
    id,
    insightCardId: card.id,
    thesis,
    status: "observing",
    relatedAssetsJson: JSON.stringify(firstHypothesis?.relatedAssets ?? []),
    triggersJson: JSON.stringify(triggers),
    risksJson: JSON.stringify(cardView.risks),
    reviewAt: input.reviewAt || defaultReviewAt(cardView.cycle),
  });
  await db.insert(validationMetrics).values(triggers.slice(0, 8).map((trigger) => ({
    id: randomUUID(),
    hypothesisId: id,
    label: trigger,
    metricType: "signal",
    targetJson: JSON.stringify({ source: "insight_card" }),
  })));
  await db.insert(reviewLogs).values({
    id: randomUUID(),
    hypothesisId: id,
    nextStatus: "observing",
    note: "从机会解读卡片保存为假设。",
  });
  await assignValidationTasksToHypothesis({
    hypothesisId: id,
    insightCardId: card.id,
  });

  return getHypothesis(id);
}

export async function recordHypothesisReview(input: {
  hypothesisId: string;
  nextStatus: HypothesisStatus;
  note?: string;
}) {
  const row = await db.query.hypotheses.findFirst({
    where: eq(hypotheses.id, input.hypothesisId),
  });
  if (!row) {
    throw new Error("Hypothesis not found.");
  }

  await db.update(hypotheses).set({
    status: input.nextStatus,
    updatedAt: sql`CURRENT_TIMESTAMP`,
  }).where(eq(hypotheses.id, row.id));
  await db.insert(reviewLogs).values({
    id: randomUUID(),
    hypothesisId: row.id,
    previousStatus: row.status,
    nextStatus: input.nextStatus,
    note: input.note?.trim() || "状态更新。",
  });

  return getHypothesis(row.id);
}
