import { listSourceSettings } from "@/server/repositories/source-settings-repository";
import { runRefreshJob } from "@/server/jobs/job-runner";
import { runRefreshHypothesesJob } from "@/server/jobs/refresh-hypotheses-job";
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

export async function runManualSourceRefresh(sourceIds?: string[]) {
  const sources = await getRefreshableSources({ sourceIds });
  const result = await runRefreshJob({ trigger: "manual_refresh", sources });
  if (result.itemsWritten > 0) {
    await runRefreshHypothesesJob();
  }
  return result;
}

export async function runScheduledSourceRefresh() {
  const sources = await getRefreshableSources({ dueOnly: true });

  if (sources.length === 0) {
    return undefined;
  }

  const result = await runRefreshJob({ trigger: "scheduled_refresh", sources });
  if (result.itemsWritten > 0) {
    await runRefreshHypothesesJob();
  }
  return result;
}
