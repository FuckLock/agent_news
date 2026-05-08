import { builtInConnectors } from "@/server/connectors/built-in-connectors";
import type { ConnectorRunResult } from "@/server/connectors/types";
import { processRawItems } from "@/server/pipeline/cluster-events";
import {
  createJobRun,
  finishJobRun,
  markJobRunning,
  type JobRunTrigger,
} from "@/server/repositories/job-repository";
import { insertRawItems } from "@/server/repositories/raw-item-repository";
import {
  getSourceCredential,
  logSourceRun,
} from "@/server/repositories/source-repository";
import { updateSourceStatus } from "@/server/repositories/source-settings-repository";
import {
  consumeSourceBudget,
  getBudgetState,
} from "@/server/services/source-budget-service";
import {
  credentialRequirements,
  type SourceSettings,
} from "@/lib/source-types";

type RunRefreshJobInput = {
  trigger: JobRunTrigger;
  sources: SourceSettings[];
};

type SourceRunSummary = {
  sourceId: string;
  connectorType: string;
  status: string;
  itemsFound: number;
  itemsWritten: number;
  failureReason?: string;
};

const runningSources = new Set<string>();

async function credentialsFor(source: SourceSettings) {
  const requirement = credentialRequirements[source.connectorType];

  if (!requirement) {
    return {};
  }

  const credential = await getSourceCredential(source.id, requirement.credentialKind);
  return credential ? { [requirement.credentialKind]: credential.plaintext } : {};
}

function failureResult(message: string): ConnectorRunResult {
  return {
    status: "failed",
    items: [],
    itemsFound: 0,
    budgetUnitsUsed: 0,
    failureReason: message,
  };
}

async function runOneSource(source: SourceSettings): Promise<SourceRunSummary> {
  if (runningSources.has(source.id)) {
    return {
      sourceId: source.id,
      connectorType: source.connectorType,
      status: "degraded",
      itemsFound: 0,
      itemsWritten: 0,
      failureReason: "该来源已有采集任务运行中。",
    };
  }

  runningSources.add(source.id);

  try {
    const budgetState = getBudgetState(source);
    const connector = builtInConnectors[source.connectorType];
    const result = budgetState
      ? failureResult("今日调用预算已用完。")
      : await connector.collect({
          source,
          credentials: await credentialsFor(source),
          maxItems: 10,
        });
    const sourceRunId = await logSourceRun({
      sourceId: source.id,
      status: result.status === "normal" ? "success" : result.status === "degraded" ? "degraded" : "failed",
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      itemsFound: result.itemsFound,
      failureReason: budgetState ? "今日调用预算已用完。" : result.failureReason,
      metadataJson: JSON.stringify(result.metadata ?? {}),
    });
    const itemsWritten = await insertRawItems({
      sourceId: source.id,
      sourceRunId,
      items: result.items,
    });

    if (itemsWritten > 0) {
      await processRawItems();
    }

    await consumeSourceBudget(source, budgetState ? 0 : result.budgetUnitsUsed);
    await updateSourceStatus({
      sourceId: source.id,
      status: budgetState ?? result.status,
      failureReason: budgetState ? "今日调用预算已用完。" : result.failureReason,
    });

    return {
      sourceId: source.id,
      connectorType: source.connectorType,
      status: budgetState ?? result.status,
      itemsFound: result.itemsFound,
      itemsWritten,
      failureReason: budgetState ? "今日调用预算已用完。" : result.failureReason,
    };
  } catch (error: unknown) {
    const failureReason = error instanceof Error ? error.message : "采集失败。";
    await logSourceRun({
      sourceId: source.id,
      status: "failed",
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      failureReason,
    });
    await updateSourceStatus({ sourceId: source.id, status: "failed", failureReason });

    return {
      sourceId: source.id,
      connectorType: source.connectorType,
      status: "failed",
      itemsFound: 0,
      itemsWritten: 0,
      failureReason,
    };
  } finally {
    runningSources.delete(source.id);
  }
}

function jobStatus(results: SourceRunSummary[]) {
  if (results.length === 0) {
    return "success";
  }

  const failures = results.filter((item) => item.status !== "normal").length;
  return failures === 0 ? "success" : failures === results.length ? "failed" : "degraded";
}

export async function runRefreshJob(input: RunRefreshJobInput) {
  const jobId = await createJobRun({
    trigger: input.trigger,
    sourceIds: input.sources.map((source) => source.id),
  });
  await markJobRunning(jobId);

  const results: SourceRunSummary[] = [];
  for (const source of input.sources) {
    results.push(await runOneSource(source));
  }

  const itemsFound = results.reduce((sum, result) => sum + result.itemsFound, 0);
  const itemsWritten = results.reduce((sum, result) => sum + result.itemsWritten, 0);
  const failures = results.filter((result) => result.failureReason);

  await finishJobRun({
    jobId,
    status: jobStatus(results),
    itemsFound,
    itemsWritten,
    failureReason: failures[0]?.failureReason,
    metadata: { results },
  });

  return {
    jobId,
    status: jobStatus(results),
    itemsFound,
    itemsWritten,
    results,
  };
}
