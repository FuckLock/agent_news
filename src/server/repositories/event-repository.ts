import { randomUUID } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { eventClusterItems, eventClusters, rawItems } from "@/db/schema";
import type { CoverageGap } from "@/server/pipeline/coverage-gap";
import type { NormalizedRawItem } from "@/server/pipeline/normalize-raw-item";
import type { EventScore } from "@/server/pipeline/score-event";

export type ClusterWithItems = {
  cluster: typeof eventClusters.$inferSelect;
  items: Array<typeof rawItems.$inferSelect>;
};

export async function listUnclusteredRawItems(limit = 200) {
  const linkedRows = await db.select({ rawItemId: eventClusterItems.rawItemId }).from(eventClusterItems);
  const linked = new Set(linkedRows.map((row) => row.rawItemId));
  const rows = await db.select().from(rawItems).orderBy(desc(rawItems.capturedAt)).limit(limit);

  return rows.filter((row) => !linked.has(row.id));
}

export async function listClustersWithItems(limit = 100): Promise<ClusterWithItems[]> {
  const [clusters, links, items] = await Promise.all([
    db.select().from(eventClusters).orderBy(desc(eventClusters.priorityScore)).limit(limit),
    db.select().from(eventClusterItems),
    db.select().from(rawItems),
  ]);
  const itemsById = new Map(items.map((item) => [item.id, item]));

  return clusters.map((cluster) => ({
    cluster,
    items: links
      .filter((link) => link.eventClusterId === cluster.id)
      .flatMap((link) => {
        const item = itemsById.get(link.rawItemId);
        return item ? [item] : [];
      }),
  }));
}

export async function createEventCluster(input: {
  title: string;
  summary?: string;
  score: EventScore;
  coverageGap: CoverageGap;
}) {
  const id = randomUUID();

  await db.insert(eventClusters).values({
    id,
    title: input.title,
    summary: input.summary,
    priorityScore: input.score.priorityScore,
    noveltyScore: input.score.noveltyScore,
    sourceCredibilityScore: input.score.sourceCredibilityScore,
    evidenceCompletenessScore: input.score.evidenceCompletenessScore,
    assetRelevanceScore: input.score.assetRelevanceScore,
    conversionScore: input.score.conversionScore,
    userMatchScore: input.score.userMatchScore,
    cycle: input.score.cycle,
    riskLevel: input.score.riskLevel,
    coverageGapJson: JSON.stringify({ ...input.coverageGap, reasons: input.score.reasons }),
  });

  return id;
}

export async function updateEventCluster(input: {
  eventClusterId: string;
  title: string;
  summary?: string;
  score: EventScore;
  coverageGap: CoverageGap;
}) {
  await db
    .update(eventClusters)
    .set({
      title: input.title,
      summary: input.summary,
      priorityScore: input.score.priorityScore,
      noveltyScore: input.score.noveltyScore,
      sourceCredibilityScore: input.score.sourceCredibilityScore,
      evidenceCompletenessScore: input.score.evidenceCompletenessScore,
      assetRelevanceScore: input.score.assetRelevanceScore,
      conversionScore: input.score.conversionScore,
      userMatchScore: input.score.userMatchScore,
      cycle: input.score.cycle,
      riskLevel: input.score.riskLevel,
      coverageGapJson: JSON.stringify({ ...input.coverageGap, reasons: input.score.reasons }),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(eventClusters.id, input.eventClusterId));
}

export async function attachRawItemToCluster(eventClusterId: string, rawItemId: string) {
  const existing = await db.query.eventClusterItems.findFirst({
    where: and(
      eq(eventClusterItems.eventClusterId, eventClusterId),
      eq(eventClusterItems.rawItemId, rawItemId),
    ),
  });

  if (existing) {
    return;
  }

  await db.insert(eventClusterItems).values({
    id: randomUUID(),
    eventClusterId,
    rawItemId,
  });
}

export async function listEventClusters(limit = 50) {
  return db.select().from(eventClusters).orderBy(desc(eventClusters.priorityScore)).limit(limit);
}
