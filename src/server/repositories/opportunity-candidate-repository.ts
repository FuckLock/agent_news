import { randomUUID } from "node:crypto";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { opportunityCandidates } from "@/db/schema";
import type { Confidence, Cycle, Risk } from "@/lib/design-tokens";
import {
  opportunityCandidateStatusValues,
  opportunityTypeValues,
  sensitiveSignalValues,
  type OpportunityCandidateStatus,
  type OpportunityCandidateView,
  type OpportunityCounterEvidence,
  type OpportunityEvidenceGap,
  type OpportunityScoreBreakdown,
  type OpportunitySourceTrace,
  type OpportunityType,
  type OpportunityValidationAction,
  type OpportunityValuePath,
  type SensitiveSignal,
} from "@/lib/opportunity-types";

type OpportunityCandidateRow = typeof opportunityCandidates.$inferSelect;

export type SaveOpportunityCandidateInput = {
  eventClusterId?: string | null;
  scanTaskId?: string | null;
  title: string;
  summary?: string | null;
  status?: OpportunityCandidateStatus;
  sensitiveSignals: SensitiveSignal[];
  opportunityTypes: OpportunityType[];
  impactObjects: string[];
  valuePath: OpportunityValuePath;
  evidenceGap: OpportunityEvidenceGap;
  nextValidationActions: OpportunityValidationAction[];
  counterEvidence: OpportunityCounterEvidence[];
  sourceTrace: OpportunitySourceTrace[];
  score: OpportunityScoreBreakdown;
  cycle: Cycle;
  riskLevel: Risk;
  confidence: Confidence;
  sourceCount: number;
  impactWindow?: string | null;
  generatedAt: string;
  metadata?: Record<string, unknown>;
};

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function parseStringArray(value: string) {
  const parsed = parseJson<unknown>(value, []);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === "string")
    : [];
}

function parseSignals(value: string): SensitiveSignal[] {
  const allowed = new Set<string>(sensitiveSignalValues);
  return parseStringArray(value).filter((item): item is SensitiveSignal => allowed.has(item));
}

function parseTypes(value: string): OpportunityType[] {
  const allowed = new Set<string>(opportunityTypeValues);
  return parseStringArray(value).filter((item): item is OpportunityType => allowed.has(item));
}

function statusFor(value: string): OpportunityCandidateStatus {
  return opportunityCandidateStatusValues.includes(value as OpportunityCandidateStatus)
    ? (value as OpportunityCandidateStatus)
    : "new";
}

function cycleFor(value: string): Cycle {
  return ["now", "oneToThree", "threeToTwelve", "long"].includes(value)
    ? (value as Cycle)
    : "now";
}

function riskFor(value: string): Risk {
  return ["low", "medium", "high"].includes(value) ? (value as Risk) : "medium";
}

function confidenceFor(value: string): Confidence {
  return ["low", "medium", "high"].includes(value) ? (value as Confidence) : "medium";
}

function fallbackValuePath(row: OpportunityCandidateRow): OpportunityValuePath {
  return {
    fromEvent: row.title,
    transmission: "候选缺少结构化价值路径，需要重新生成。",
    possibleOutcomes: [],
    impactedObjects: [],
    noTradeInstruction: true,
  };
}

function scoreFor(row: OpportunityCandidateRow): OpportunityScoreBreakdown {
  return {
    sensitivity: row.sensitivityScore,
    valuePath: row.valuePathScore,
    evidenceStrength: row.evidenceStrengthScore,
    attentionTiming: row.attentionTimingScore,
    counterEvidenceRisk: row.counterEvidenceRiskScore,
    total: row.priorityScore,
    reasons: parseStringArray(row.scoringReasonsJson),
  };
}

function toCandidate(row: OpportunityCandidateRow): OpportunityCandidateView {
  return {
    id: row.id,
    eventClusterId: row.eventClusterId,
    scanTaskId: row.scanTaskId,
    title: row.title,
    summary: row.summary,
    status: statusFor(row.status),
    sensitiveSignals: parseSignals(row.sensitiveSignalsJson),
    opportunityTypes: parseTypes(row.opportunityTypesJson),
    impactObjects: parseStringArray(row.impactObjectsJson),
    valuePath: parseJson(row.valuePathJson, fallbackValuePath(row)),
    evidenceGap: parseJson(row.evidenceGapJson, {
      presentEvidence: [],
      missingEvidence: [],
      missingSources: [],
      priceEvidenceMissing: true,
      counterEvidenceMissing: true,
      note: "缺少证据缺口结构，需要重新生成。",
    }),
    nextValidationActions: parseJson(row.nextValidationActionsJson, []),
    counterEvidence: parseJson(row.counterEvidenceJson, []),
    sourceTrace: parseJson(row.sourceTraceJson, []),
    score: scoreFor(row),
    cycle: cycleFor(row.cycle),
    riskLevel: riskFor(row.riskLevel),
    confidence: confidenceFor(row.confidence),
    generatedAt: row.generatedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function values(input: SaveOpportunityCandidateInput) {
  return {
    eventClusterId: input.eventClusterId ?? null,
    scanTaskId: input.scanTaskId ?? null,
    title: input.title,
    summary: input.summary,
    status: input.status ?? "new",
    priorityScore: input.score.total,
    sensitivityScore: input.score.sensitivity,
    valuePathScore: input.score.valuePath,
    evidenceStrengthScore: input.score.evidenceStrength,
    attentionTimingScore: input.score.attentionTiming,
    counterEvidenceRiskScore: input.score.counterEvidenceRisk,
    sensitiveSignalsJson: JSON.stringify(input.sensitiveSignals),
    opportunityTypesJson: JSON.stringify(input.opportunityTypes),
    impactObjectsJson: JSON.stringify(input.impactObjects),
    valuePathJson: JSON.stringify(input.valuePath),
    evidenceGapJson: JSON.stringify(input.evidenceGap),
    nextValidationActionsJson: JSON.stringify(input.nextValidationActions),
    counterEvidenceJson: JSON.stringify(input.counterEvidence),
    sourceTraceJson: JSON.stringify(input.sourceTrace),
    scoringReasonsJson: JSON.stringify(input.score.reasons),
    cycle: input.cycle,
    riskLevel: input.riskLevel,
    confidence: input.confidence,
    sourceCount: input.sourceCount,
    impactWindow: input.impactWindow,
    generatedAt: input.generatedAt,
    metadataJson: JSON.stringify(input.metadata ?? {}),
    updatedAt: sql`CURRENT_TIMESTAMP`,
  };
}

export async function listOpportunityCandidates(input: {
  status?: OpportunityCandidateStatus;
  limit?: number;
} = {}) {
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);
  const rows = input.status
    ? await db
        .select()
        .from(opportunityCandidates)
        .where(eq(opportunityCandidates.status, input.status))
        .orderBy(desc(opportunityCandidates.priorityScore), desc(opportunityCandidates.generatedAt))
        .limit(limit)
    : await db
        .select()
        .from(opportunityCandidates)
        .orderBy(desc(opportunityCandidates.priorityScore), desc(opportunityCandidates.generatedAt))
        .limit(limit);

  return rows.map(toCandidate);
}

export async function getOpportunityCandidate(id: string) {
  const row = await db.query.opportunityCandidates.findFirst({
    where: eq(opportunityCandidates.id, id),
  });
  return row ? toCandidate(row) : undefined;
}

export async function upsertOpportunityCandidate(input: SaveOpportunityCandidateInput) {
  const existing = input.eventClusterId
    ? await db.query.opportunityCandidates.findFirst({
        where: and(
          eq(opportunityCandidates.eventClusterId, input.eventClusterId),
          input.scanTaskId
            ? eq(opportunityCandidates.scanTaskId, input.scanTaskId)
            : isNull(opportunityCandidates.scanTaskId),
        ),
      })
    : undefined;

  if (!existing) {
    const id = randomUUID();
    await db.insert(opportunityCandidates).values({ id, ...values(input) });
    return { candidate: await getOpportunityCandidate(id), created: true };
  }

  const currentStatus = statusFor(existing.status);
  await db
    .update(opportunityCandidates)
    .set(values({ ...input, status: currentStatus === "ignored" ? "ignored" : input.status ?? currentStatus }))
    .where(eq(opportunityCandidates.id, existing.id));

  return { candidate: await getOpportunityCandidate(existing.id), created: false };
}

export async function updateOpportunityCandidateStatus(input: {
  id: string;
  status: OpportunityCandidateStatus;
}) {
  await db
    .update(opportunityCandidates)
    .set({
      status: input.status,
      ignoredAt: input.status === "ignored" ? new Date().toISOString() : null,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(opportunityCandidates.id, input.id));

  return getOpportunityCandidate(input.id);
}

export async function setOpportunityCandidateFavorite(input: {
  id: string;
  isFavorite: boolean;
}) {
  await db
    .update(opportunityCandidates)
    .set({
      isFavorite: input.isFavorite,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(opportunityCandidates.id, input.id));

  return getOpportunityCandidate(input.id);
}
