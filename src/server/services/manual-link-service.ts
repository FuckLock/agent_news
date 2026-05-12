import { randomUUID } from "node:crypto";
import {
  createJobRun,
  finishJobRun,
  markJobRunning,
} from "@/server/repositories/job-repository";
import { runRefreshHypothesesJob } from "@/server/jobs/refresh-hypotheses-job";
import { processRawItems } from "@/server/pipeline/cluster-events";
import { insertRawItems } from "@/server/repositories/raw-item-repository";
import { generateOpportunityCandidates } from "@/server/services/opportunity-service";
import { logSourceRun } from "@/server/repositories/source-repository";
import {
  listSourceSettings,
  updateSourceStatus,
} from "@/server/repositories/source-settings-repository";
import type { CollectedRawItem } from "@/server/connectors/types";

export type ManualLinkInput = {
  url: string;
  title?: string;
  summary?: string;
};

function identifyLink(url: URL): Pick<CollectedRawItem, "sourceType" | "mediaType"> {
  const hostname = url.hostname.replace(/^www\./, "");

  if (hostname === "youtube.com" || hostname === "youtu.be") {
    return { sourceType: "youtube", mediaType: "video" };
  }

  if (hostname.endsWith("sec.gov")) {
    return { sourceType: "sec_edgar", mediaType: "filing" };
  }

  if (hostname.endsWith("stlouisfed.org")) {
    return { sourceType: "fred", mediaType: "data" };
  }

  return { sourceType: "manual", mediaType: "article" };
}

function titleFromUrl(url: URL) {
  const path = decodeURIComponent(url.pathname).split("/").filter(Boolean).at(-1);
  return path ? `${url.hostname} / ${path}` : url.hostname;
}

async function runOpportunityGeneration() {
  try {
    return await generateOpportunityCandidates();
  } catch (error: unknown) {
    return {
      scannedClusters: 0,
      candidatesCreated: 0,
      candidatesUpdated: 0,
      failures: [{
        eventClusterId: "manual_link",
        reason: error instanceof Error ? error.message : "机会候选生成失败。",
      }],
    };
  }
}

export async function saveManualLink(input: ManualLinkInput) {
  const parsedUrl = new URL(input.url);
  const rawItemId = randomUUID();
  const manualSource = (await listSourceSettings()).find(
    (source) => source.connectorType === "manual",
  );

  if (!manualSource) {
    throw new Error("Manual source is not configured.");
  }

  const jobId = await createJobRun({
    trigger: "manual_link",
    sourceIds: [manualSource.id],
    metadata: { url: parsedUrl.href },
  });
  await markJobRunning(jobId);

  const sourceRunId = await logSourceRun({
    sourceId: manualSource.id,
    status: "success",
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    itemsFound: 1,
    itemsWritten: 1,
    metadataJson: JSON.stringify({ manualLink: true }),
  });
  const item: CollectedRawItem = {
    id: rawItemId,
    ...identifyLink(parsedUrl),
    title: input.title?.trim() || titleFromUrl(parsedUrl),
    url: parsedUrl.href,
    summary: input.summary?.trim(),
    rawMetadata: { originalUrl: parsedUrl.href, ingestion: "manual_link" },
    manualStatus: "pending_ai_card",
  };
  const itemsWritten = await insertRawItems({
    sourceId: manualSource.id,
    sourceRunId,
    items: [item],
  });

  await processRawItems();
  const opportunityGeneration = itemsWritten > 0
    ? await runOpportunityGeneration()
    : undefined;
  if (itemsWritten > 0) {
    await runRefreshHypothesesJob();
  }
  await updateSourceStatus({ sourceId: manualSource.id, status: "normal" });
  await finishJobRun({
    jobId,
    status: "success",
    itemsFound: 1,
    itemsWritten,
    metadata: { manualLink: parsedUrl.href, opportunityGeneration },
  });

  return { jobId, item, itemsWritten, rawItemId, opportunityGeneration };
}
