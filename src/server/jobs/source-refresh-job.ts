import { listSourceSettings } from "@/server/repositories/source-settings-repository";
import { runRefreshJob } from "@/server/jobs/job-runner";
import { runRefreshHypothesesJob } from "@/server/jobs/refresh-hypotheses-job";
import { mergeJobRunMetadata } from "@/server/repositories/job-repository";
import { generateOpportunityCandidates } from "@/server/services/opportunity-service";
import type { SourceSettings } from "@/lib/source-types";

function lastAttemptAt(source: SourceSettings) {
  const candidates = [source.lastSuccessAt, source.lastFailureAt].filter(
    (value): value is string => Boolean(value),
  );

  return candidates.sort().at(-1);
}

function isDue(source: SourceSettings, now = new Date()) {
  if (!source.enabled || source.refreshFrequencyMinutes <= 0) {
    return false;
  }

  if (source.budget.dailyLimit > 0 && source.budget.remainingToday <= 0) {
    return false;
  }

  const lastAttempt = lastAttemptAt(source);
  if (!lastAttempt) {
    return true;
  }

  return now.getTime() - new Date(lastAttempt).getTime() >=
    source.refreshFrequencyMinutes * 60_000;
}

export async function getRefreshableSources(input?: {
  sourceIds?: string[];
  dueOnly?: boolean;
}) {
  const sources = await listSourceSettings();
  const selectedIds = new Set(input?.sourceIds ?? []);

  return sources.filter((source) => {
    if (!source.enabled) {
      return false;
    }

    if (selectedIds.size > 0 && !selectedIds.has(source.id)) {
      return false;
    }

    return input?.dueOnly ? isDue(source) : true;
  });
}

async function runOpportunityGeneration(jobId: string) {
  try {
    const generation = await generateOpportunityCandidates();
    await mergeJobRunMetadata(jobId, {
      opportunityGeneration: {
        status: "success",
        ...generation,
      },
    });
    return generation;
  } catch (error: unknown) {
    const failureReason = error instanceof Error ? error.message : "机会候选生成失败。";
    const generation = {
      scannedClusters: 0,
      candidatesCreated: 0,
      candidatesUpdated: 0,
      failures: [{ eventClusterId: "job", reason: failureReason }],
    };
    await mergeJobRunMetadata(jobId, {
      opportunityGeneration: {
        status: "failed",
        failureReason,
      },
    });
    return generation;
  }
}

export async function runManualSourceRefresh(sourceIds?: string[]) {
  const sources = await getRefreshableSources({ sourceIds });
  const result = await runRefreshJob({ trigger: "manual_refresh", sources });
  const opportunityGeneration = result.itemsWritten > 0
    ? await runOpportunityGeneration(result.jobId)
    : undefined;
  if (result.itemsWritten > 0) {
    await runRefreshHypothesesJob();
  }
  return { ...result, opportunityGeneration };
}

export async function runScheduledSourceRefresh() {
  const sources = await getRefreshableSources({ dueOnly: true });

  if (sources.length === 0) {
    return undefined;
  }

  const result = await runRefreshJob({ trigger: "scheduled_refresh", sources });
  const opportunityGeneration = result.itemsWritten > 0
    ? await runOpportunityGeneration(result.jobId)
    : undefined;
  if (result.itemsWritten > 0) {
    await runRefreshHypothesesJob();
  }
  return { ...result, opportunityGeneration };
}
