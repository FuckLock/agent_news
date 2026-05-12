import { migrate } from "@/db/migrate";
import type { TodayOpportunitySummary } from "@/lib/opportunity-types";
import type { ScanTaskConfig, ScanTaskSource } from "@/lib/scan-task-types";
import { disclaimerText } from "@/lib/event-types";
import {
  detectOpportunitySignals,
  type OpportunityDetection,
} from "@/server/pipeline/detect-opportunity-signals";
import { normalizeRawItem, type NormalizedRawItem } from "@/server/pipeline/normalize-raw-item";
import { scoreOpportunity } from "@/server/pipeline/score-opportunity";
import { listClustersWithItems, type ClusterWithItems } from "@/server/repositories/event-repository";
import {
  listOpportunityCandidates,
  setOpportunityCandidateFavorite,
  updateOpportunityCandidateStatus,
  upsertOpportunityCandidate,
} from "@/server/repositories/opportunity-candidate-repository";
import { listScanTasks } from "@/server/repositories/scan-task-repository";
import { listSourceSettings } from "@/server/repositories/source-settings-repository";
import type { OpportunityCandidateStatus } from "@/lib/opportunity-types";

export type OpportunityGenerationSummary = {
  scannedClusters: number;
  candidatesCreated: number;
  candidatesUpdated: number;
  failures: Array<{ eventClusterId: string; reason: string }>;
};

const sourceAliases: Record<ScanTaskSource, string[]> = {
  gdelt: ["gdelt"],
  rss: ["rss"],
  customRss: ["rss"],
  manualLink: ["manual"],
  youtubeMetadata: ["youtube"],
  secEdgar: ["sec_edgar"],
  fred: ["fred"],
  v2SourceReference: ["reference"],
};

function textFor(cluster: ClusterWithItems["cluster"], items: NormalizedRawItem[]) {
  return [
    cluster.title,
    cluster.summary,
    items.map((item) => `${item.title} ${item.summary ?? ""} ${item.terms.join(" ")} ${item.sourceType}`).join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function includesAny(text: string, values: string[]) {
  return values
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
    .some((value) => text.includes(value));
}

function scanTaskScore(input: {
  task: ScanTaskConfig;
  detection: OpportunityDetection;
  items: NormalizedRawItem[];
  text: string;
}) {
  if (!input.task.enabled || input.task.status !== "enabled") {
    return Number.NEGATIVE_INFINITY;
  }

  if (includesAny(input.text, input.task.rules.excludedKeywords)) {
    return Number.NEGATIVE_INFINITY;
  }

  const sourceTypes = new Set(input.items.map((item) => item.sourceType));
  const sourceMatches = input.task.sources.flatMap((source) => sourceAliases[source] ?? [source])
    .filter((source) => sourceTypes.has(source)).length;
  const keywordMatches = input.task.keywords.filter((keyword) => includesAny(input.text, [keyword])).length;
  const requiredKeywordMatches = input.task.rules.requiredKeywords.filter((keyword) => includesAny(input.text, [keyword])).length;
  const signalMatches = input.task.rules.sensitiveSignals
    .filter((signal) => input.detection.sensitiveSignals.includes(signal)).length;
  const typeMatches = input.task.opportunityTypes
    .filter((type) => input.detection.opportunityTypes.includes(type)).length;
  const sourceCountPenalty = sourceTypes.size < input.task.rules.minimumSourceCount ? 3 : 0;

  return (
    sourceMatches * 2 +
    keywordMatches * 3 +
    requiredKeywordMatches * 4 +
    signalMatches * 2 +
    typeMatches * 2 -
    sourceCountPenalty
  );
}

function bestScanTask(input: {
  tasks: ScanTaskConfig[];
  cluster: ClusterWithItems["cluster"];
  items: NormalizedRawItem[];
  detection: OpportunityDetection;
}) {
  const text = textFor(input.cluster, input.items);
  let selected: ScanTaskConfig | undefined;
  let bestScore = 0;

  for (const task of input.tasks) {
    const score = scanTaskScore({ task, detection: input.detection, items: input.items, text });
    if (score > bestScore) {
      selected = task;
      bestScore = score;
    }
  }

  return selected;
}

function normalizeCycle(value: string) {
  return ["now", "oneToThree", "threeToTwelve", "long"].includes(value)
    ? value as "now" | "oneToThree" | "threeToTwelve" | "long"
    : "now";
}

function normalizeRisk(value: string) {
  return ["low", "medium", "high"].includes(value)
    ? value as "low" | "medium" | "high"
    : "medium";
}

async function getSourceHealthLabel() {
  const sources = await listSourceSettings();
  const enabled = sources.filter((source) => source.enabled);
  const normal = enabled.filter((source) => source.status === "normal").length;
  const degraded = enabled.filter((source) =>
    source.status === "degraded" || source.status === "failed" || source.status === "quota_insufficient",
  ).length;
  const unconfigured = sources.filter((source) => !source.enabled || source.status === "unconfigured").length;

  return `${normal} 个正常 · ${degraded} 个降级 · ${unconfigured} 个未配置`;
}

export async function generateOpportunityCandidates(input: {
  limit?: number;
} = {}): Promise<OpportunityGenerationSummary> {
  migrate();
  const [clusters, tasks] = await Promise.all([
    listClustersWithItems(input.limit ?? 100),
    listScanTasks(),
  ]);
  const activeTasks = tasks.filter((task) => task.enabled && task.status === "enabled");
  const summary: OpportunityGenerationSummary = {
    scannedClusters: clusters.length,
    candidatesCreated: 0,
    candidatesUpdated: 0,
    failures: [],
  };

  for (const clusterWithItems of clusters) {
    const normalizedItems = clusterWithItems.items.map(normalizeRawItem);
    if (normalizedItems.length === 0) {
      continue;
    }

    try {
      const baseDetection = detectOpportunitySignals({
        cluster: clusterWithItems.cluster,
        items: normalizedItems,
      });
      const scanTask = bestScanTask({
        tasks: activeTasks,
        cluster: clusterWithItems.cluster,
        items: normalizedItems,
        detection: baseDetection,
      });
      const detection = detectOpportunitySignals({
        cluster: clusterWithItems.cluster,
        items: normalizedItems,
        scanTask,
      });
      const score = scoreOpportunity({
        cluster: clusterWithItems.cluster,
        detection,
        items: normalizedItems,
      });
      const result = await upsertOpportunityCandidate({
        eventClusterId: clusterWithItems.cluster.id,
        scanTaskId: scanTask?.id ?? null,
        title: detection.title,
        summary: detection.summary,
        sensitiveSignals: detection.sensitiveSignals,
        opportunityTypes: detection.opportunityTypes,
        impactObjects: detection.impactObjects,
        valuePath: detection.valuePath,
        evidenceGap: detection.evidenceGap,
        nextValidationActions: detection.nextValidationActions,
        counterEvidence: detection.counterEvidence,
        sourceTrace: detection.sourceTrace,
        score,
        cycle: normalizeCycle(clusterWithItems.cluster.cycle),
        riskLevel: normalizeRisk(clusterWithItems.cluster.riskLevel),
        confidence: detection.confidence,
        sourceCount: detection.sourceCount,
        impactWindow: detection.impactWindow,
        generatedAt: new Date().toISOString(),
        metadata: {
          scanTaskName: scanTask?.name ?? null,
          generatorVersion: "v1.5.1-phase3",
        },
      });

      if (result.created) {
        summary.candidatesCreated += 1;
      } else {
        summary.candidatesUpdated += 1;
      }
    } catch (error: unknown) {
      summary.failures.push({
        eventClusterId: clusterWithItems.cluster.id,
        reason: error instanceof Error ? error.message : "机会候选生成失败。",
      });
    }
  }

  return summary;
}

export async function getTodayOpportunities(input: {
  status?: OpportunityCandidateStatus;
  limit?: number;
} = {}): Promise<TodayOpportunitySummary> {
  migrate();
  const [candidates, sourceHealthLabel] = await Promise.all([
    listOpportunityCandidates(input),
    getSourceHealthLabel(),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    candidates,
    highSensitivityCount: candidates.filter((candidate) => candidate.score.sensitivity >= 24).length,
    pendingValidationCount: candidates.filter((candidate) => candidate.nextValidationActions.length > 0).length,
    sourceHealthLabel,
    disclaimer: disclaimerText,
  };
}

export async function setOpportunityStatus(input: {
  id: string;
  status: OpportunityCandidateStatus;
}) {
  migrate();
  const candidate = await updateOpportunityCandidateStatus(input);
  if (!candidate) {
    throw new Error("机会候选不存在。");
  }
  return candidate;
}

export async function setOpportunityFavorite(input: {
  id: string;
  isFavorite: boolean;
}) {
  migrate();
  const candidate = await setOpportunityCandidateFavorite(input);
  if (!candidate) {
    throw new Error("机会候选不存在。");
  }
  return candidate;
}
