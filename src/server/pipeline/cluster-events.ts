import { calculateCoverageGap } from "@/server/pipeline/coverage-gap";
import {
  normalizeRawItem,
  similarity,
  type NormalizedRawItem,
} from "@/server/pipeline/normalize-raw-item";
import { scoreEvent } from "@/server/pipeline/score-event";
import { ensureEvidenceForRawItem } from "@/server/repositories/evidence-repository";
import {
  attachRawItemToCluster,
  createEventCluster,
  listClustersWithItems,
  listUnclusteredRawItems,
  updateEventCluster,
  type ClusterWithItems,
} from "@/server/repositories/event-repository";
import { calculateUserMatchScore } from "@/server/repositories/watch-target-repository";

type ProcessResult = {
  processedRawItems: number;
  createdClusters: number;
  updatedClusters: number;
};

function bestClusterFor(item: NormalizedRawItem, clusters: ClusterWithItems[]) {
  let best: { cluster: ClusterWithItems; score: number } | undefined;

  for (const cluster of clusters) {
    const normalizedItems = cluster.items.map(normalizeRawItem);
    const score = Math.max(0, ...normalizedItems.map((candidate) => similarity(item, candidate)));

    if (!best || score > best.score) {
      best = { cluster, score };
    }
  }

  return best && best.score >= 0.35 ? best.cluster : undefined;
}

function clusterTitle(items: NormalizedRawItem[]) {
  return items.sort((left, right) => right.terms.length - left.terms.length)[0]?.title ?? "Untitled event";
}

function clusterSummary(items: NormalizedRawItem[]) {
  const summary = items.find((item) => item.summary)?.summary;
  const sources = [...new Set(items.map((item) => item.sourceType))].join(", ");

  return summary
    ? `${summary} 来源覆盖：${sources}`
    : `聚合 ${items.length} 条原始信息。来源覆盖：${sources}`;
}

async function scoreAndPersist(eventClusterId: string, items: NormalizedRawItem[]) {
  const coverageGap = calculateCoverageGap(items);
  const userMatchScore = await calculateUserMatchScore(items);
  const score = scoreEvent(items, userMatchScore);

  await updateEventCluster({
    eventClusterId,
    title: clusterTitle(items),
    summary: clusterSummary(items),
    score,
    coverageGap,
  });
}

async function createScoredCluster(item: NormalizedRawItem) {
  const items = [item];
  const coverageGap = calculateCoverageGap(items);
  const userMatchScore = await calculateUserMatchScore(items);
  const score = scoreEvent(items, userMatchScore);

  return createEventCluster({
    title: clusterTitle(items),
    summary: clusterSummary(items),
    score,
    coverageGap,
  });
}

export async function processRawItems(limit = 200): Promise<ProcessResult> {
  const rawRows = await listUnclusteredRawItems(limit);
  const clusters = await listClustersWithItems();
  let createdClusters = 0;
  let updatedClusters = 0;

  for (const row of rawRows) {
    const item = normalizeRawItem(row);
    const matchedCluster = bestClusterFor(item, clusters);
    const eventClusterId = matchedCluster
      ? matchedCluster.cluster.id
      : await createScoredCluster(item);

    if (!matchedCluster) {
      createdClusters += 1;
      clusters.push({
        cluster: {
          id: eventClusterId,
          title: item.title,
          summary: item.summary ?? null,
          status: "open",
          priorityScore: 0,
          noveltyScore: 0,
          sourceCredibilityScore: 0,
          evidenceCompletenessScore: 0,
          assetRelevanceScore: 0,
          conversionScore: 0,
          userMatchScore: 0,
          cycle: "now",
          riskLevel: "medium",
          coverageGapJson: "{}",
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        },
        items: [],
      });
    } else {
      updatedClusters += 1;
    }

    await attachRawItemToCluster(eventClusterId, row.id);
    await ensureEvidenceForRawItem({ eventClusterId, item });

    const cluster = clusters.find((entry) => entry.cluster.id === eventClusterId);
    if (cluster) {
      cluster.items.push(row);
      await scoreAndPersist(eventClusterId, cluster.items.map(normalizeRawItem));
    }
  }

  return { processedRawItems: rawRows.length, createdClusters, updatedClusters };
}
