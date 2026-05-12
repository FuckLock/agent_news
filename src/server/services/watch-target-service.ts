import type { WatchTargetType } from "@/lib/watch-types";
import { calculateCoverageGap } from "@/server/pipeline/coverage-gap";
import { normalizeRawItem } from "@/server/pipeline/normalize-raw-item";
import { scoreEvent } from "@/server/pipeline/score-event";
import { listEventSummaries } from "@/server/repositories/event-query-repository";
import { listClustersWithItems, updateEventCluster } from "@/server/repositories/event-repository";
import { generateOpportunityCandidates } from "@/server/services/opportunity-service";
import {
  calculateUserMatchScore,
  createWatchTarget,
  deleteWatchTarget,
  listWatchTargets,
  updateWatchTarget,
} from "@/server/repositories/watch-target-repository";

function words(value: string) {
  return value.toLowerCase().match(/[a-z0-9]{2,}|[\u4e00-\u9fa5]{2,}/g) ?? [];
}

async function refreshWatchScores() {
  const clusters = await listClustersWithItems(300);
  let updated = 0;

  for (const cluster of clusters) {
    const items = cluster.items.map(normalizeRawItem);
    const coverageGap = calculateCoverageGap(items);
    const userMatchScore = await calculateUserMatchScore(items);
    const score = scoreEvent(items, userMatchScore);
    await updateEventCluster({
      eventClusterId: cluster.cluster.id,
      title: cluster.cluster.title,
      summary: cluster.cluster.summary ?? undefined,
      score,
      coverageGap,
    });
    updated += 1;
  }

  return updated;
}

export async function listWatchTargetsWithMatches() {
  const [targets, events] = await Promise.all([
    listWatchTargets(),
    listEventSummaries({ dateRange: "all", limit: 200 }),
  ]);

  return targets.map((target) => {
    const candidates = [target.label, ...target.keywords, target.targetType].flatMap(words);
    const matchedEvents = events.filter((event) => {
      const text = [
        event.title,
        event.summary ?? "",
        event.assetClasses.join(" "),
        event.regions.join(" "),
        event.sources.map((source) => source.title).join(" "),
      ].join(" ").toLowerCase();
      return candidates.some((candidate) => text.includes(candidate));
    });
    return {
      ...target,
      matchCount: matchedEvents.length,
      recentMatches: matchedEvents.slice(0, 3).map((event) => ({
        id: event.id,
        priorityScore: event.priorityScore,
        title: event.title,
      })),
    };
  });
}

export async function createTargetAndRefresh(input: {
  keywords: string[];
  label: string;
  priority: number;
  reason?: string;
  targetType: WatchTargetType;
}) {
  const target = await createWatchTarget(input);
  const rescoredEvents = await refreshWatchScores();
  const opportunityGeneration = await generateOpportunityCandidates();
  return { opportunityGeneration, rescoredEvents, target, targets: await listWatchTargetsWithMatches() };
}

export async function updateTargetAndRefresh(input: {
  id: string;
  keywords: string[];
  label: string;
  priority: number;
  reason?: string;
  targetType: WatchTargetType;
}) {
  const target = await updateWatchTarget(input);
  const rescoredEvents = await refreshWatchScores();
  const opportunityGeneration = await generateOpportunityCandidates();
  return { opportunityGeneration, rescoredEvents, target, targets: await listWatchTargetsWithMatches() };
}

export async function deleteTargetAndRefresh(id: string) {
  await deleteWatchTarget(id);
  const rescoredEvents = await refreshWatchScores();
  const opportunityGeneration = await generateOpportunityCandidates();
  return { opportunityGeneration, rescoredEvents, targets: await listWatchTargetsWithMatches() };
}
