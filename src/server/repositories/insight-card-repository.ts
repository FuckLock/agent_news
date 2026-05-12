import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { eventClusterItems, eventClusters, insightCards, rawItems } from "@/db/schema";
import type { InsightCardView } from "@/lib/insight-card-types";
import type { OpportunityCandidateView } from "@/lib/opportunity-types";
import type { InsightCardOutput } from "@/server/ai/schemas/insight-card-schema";
import { getOpportunityCandidate } from "@/server/repositories/opportunity-candidate-repository";

type InsightCardRow = typeof insightCards.$inferSelect;
type RawItemRow = typeof rawItems.$inferSelect;

export type InsightGenerationEvent = {
  id: string;
  title: string;
  summary?: string | null;
  priorityScore: number;
  cycle: string;
  riskLevel: string;
  coverageGap: unknown;
};

export type InsightGenerationSource = {
  event?: InsightGenerationEvent;
  opportunity?: OpportunityCandidateView;
  rawItems: RawItemRow[];
};

export type InsightCardReference = {
  eventClusterId?: string;
  manualRawItemId?: string;
  opportunityCandidateId?: string;
};

function parseJson(value: string, fallback: unknown) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return fallback;
  }
}

function rowToCard(row: InsightCardRow): InsightCardView {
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
    confidence: row.confidence as InsightCardView["confidence"],
    cycle: row.cycle as InsightCardView["cycle"],
    cycleRationale: row.cycleRationale,
    evidenceGap: parseJson(row.evidenceGapJson, {
      counterEvidenceMissing: true,
      missingEvidence: [],
      missingSources: [],
      note: "证据缺口未记录。",
      presentEvidence: [],
      priceEvidenceMissing: true,
    }) as InsightCardView["evidenceGap"],
    researchQuestions: parseJson(row.researchQuestionsJson, []) as string[],
    sourceLinks: parseJson(row.sourceLinksJson, []) as InsightCardView["sourceLinks"],
    generationStatus: row.generationStatus as InsightCardView["generationStatus"],
    model: row.model,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function referenceWhere(reference: InsightCardReference) {
  if (reference.opportunityCandidateId) {
    return eq(insightCards.opportunityCandidateId, reference.opportunityCandidateId);
  }

  if (reference.eventClusterId) {
    return eq(insightCards.eventClusterId, reference.eventClusterId);
  }

  if (reference.manualRawItemId) {
    return eq(insightCards.manualRawItemId, reference.manualRawItemId);
  }

  throw new Error("Insight card reference is required.");
}

export async function findInsightCard(reference: InsightCardReference) {
  const row = await db.query.insightCards.findFirst({
    where: referenceWhere(reference),
  });

  return row ? rowToCard(row) : undefined;
}

export async function findInsightCardById(id: string) {
  const row = await db.query.insightCards.findFirst({
    where: eq(insightCards.id, id),
  });

  return row ? rowToCard(row) : undefined;
}

async function loadEventSource(eventClusterId: string): Promise<Omit<InsightGenerationSource, "opportunity">> {
  const cluster = await db.query.eventClusters.findFirst({
    where: eq(eventClusters.id, eventClusterId),
  });
  if (!cluster) {
    throw new Error("Event cluster not found.");
  }

  const links = await db.query.eventClusterItems.findMany({
    where: eq(eventClusterItems.eventClusterId, cluster.id),
  });
  const rawItemIds = links.map((link) => link.rawItemId);
  const linkedItems = rawItemIds.length > 0
    ? await db.query.rawItems.findMany({ where: inArray(rawItems.id, rawItemIds) })
    : [];

  return {
    event: {
      id: cluster.id,
      title: cluster.title,
      summary: cluster.summary,
      priorityScore: cluster.priorityScore,
      cycle: cluster.cycle,
      riskLevel: cluster.riskLevel,
      coverageGap: parseJson(cluster.coverageGapJson, {}),
    },
    rawItems: linkedItems,
  };
}

export async function loadInsightGenerationSource(
  reference: InsightCardReference,
): Promise<InsightGenerationSource> {
  if (reference.opportunityCandidateId) {
    const opportunity = await getOpportunityCandidate(reference.opportunityCandidateId);
    if (!opportunity) {
      throw new Error("Opportunity candidate not found.");
    }
    if (!opportunity.eventClusterId) {
      throw new Error("Opportunity candidate is not linked to an event cluster.");
    }

    const source = await loadEventSource(opportunity.eventClusterId);
    return { ...source, opportunity };
  }

  if (reference.manualRawItemId) {
    const rawItem = await db.query.rawItems.findFirst({
      where: eq(rawItems.id, reference.manualRawItemId),
    });

    if (!rawItem) {
      throw new Error("Manual raw item not found.");
    }

    return { rawItems: [rawItem] };
  }

  if (!reference.eventClusterId) {
    throw new Error("Event cluster id is required.");
  }

  return loadEventSource(reference.eventClusterId);
}

export async function saveInsightCard(input: {
  card: InsightCardOutput;
  generationStatus: InsightCardView["generationStatus"];
  model?: string;
  reference: InsightCardReference;
}) {
  const existing = await db.query.insightCards.findFirst({
    where: referenceWhere(input.reference),
  });
  const values = {
    confidence: input.card.confidence,
    cycle: input.card.cycle,
    cycleRationale: input.card.cycleRationale,
    counterEvidenceJson: JSON.stringify(input.card.counterEvidence),
    evidenceGapJson: JSON.stringify(input.card.evidenceGap),
    evidenceMatrixJson: JSON.stringify(input.card.evidenceMatrix),
    factsJson: JSON.stringify(input.card.facts),
    generationStatus: input.generationStatus,
    hypothesesJson: JSON.stringify(input.card.hypotheses),
    impactObjectsJson: JSON.stringify(input.card.impactObjects),
    inferencesJson: JSON.stringify(input.card.inferences),
    model: input.model,
    nextValidationActionsJson: JSON.stringify(input.card.nextValidationActions),
    opportunityTypesJson: JSON.stringify(input.card.opportunityTypes),
    researchQuestionsJson: JSON.stringify(input.card.researchQuestions),
    risksJson: JSON.stringify(input.card.risks),
    scoreBreakdownJson: JSON.stringify(input.card.scoreBreakdown),
    sensitiveSignalsJson: JSON.stringify(input.card.sensitiveSignals),
    sourceLinksJson: JSON.stringify(input.card.sourceLinks),
    sourceTraceJson: JSON.stringify(input.card.sourceTrace),
    summaryZh: input.card.summaryZh,
    title: input.card.title,
    validationTaskDraftsJson: JSON.stringify(input.card.validationTaskDrafts),
    valuePathJson: JSON.stringify(input.card.valuePath),
  };

  if (existing) {
    await db
      .update(insightCards)
      .set({ ...values, updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(eq(insightCards.id, existing.id));
    return findInsightCardById(existing.id);
  }

  const id = randomUUID();
  await db.insert(insightCards).values({
    id,
    eventClusterId: input.reference.eventClusterId,
    manualRawItemId: input.reference.manualRawItemId,
    opportunityCandidateId: input.reference.opportunityCandidateId,
    ...values,
  });

  return findInsightCard(input.reference);
}
