import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { evidence, hypotheses as hypothesesTable } from "@/db/schema";
import type { EvidenceTimelineItem, HypothesisView } from "@/lib/hypothesis-types";
import type { EventSummary, EventSourceLink } from "@/lib/event-types";
import { listHypotheses } from "@/server/repositories/hypothesis-repository";
import { listEventSummaries } from "@/server/repositories/event-query-repository";
import {
  createNewEvidenceNotification,
  createValidationTaskEvidenceNotification,
} from "@/server/services/notification-service";
import {
  listValidationTasks,
  updateValidationTask,
} from "@/server/repositories/validation-task-repository";

const stopTerms = new Set([
  "可能",
  "影响",
  "相关",
  "需要",
  "证据",
  "验证",
  "market",
  "source",
  "signal",
  "review",
]);
const counterPattern = /deny|denies|cancel|delay|weak|lower|反驳|取消|推迟|削弱|下调|放缓/i;

function tokenize(value: string) {
  return (value.toLowerCase().match(/[a-z0-9]{3,}|[\u4e00-\u9fa5]{2,}/g) ?? [])
    .filter((term) => !stopTerms.has(term));
}

function evidenceTypeFor(source: EventSourceLink) {
  if (source.evidenceType) {
    return source.evidenceType;
  }
  if (source.sourceType === "sec_edgar") {
    return "primary";
  }
  if (source.sourceType === "fred") {
    return "data";
  }
  return "news";
}

function eventText(event: EventSummary) {
  return [
    event.title,
    event.summary,
    event.sourceTypes.join(" "),
    event.sources.map((source) => source.title).join(" "),
  ].filter(Boolean).join(" ").toLowerCase();
}

function hypothesisTerms(hypothesis: HypothesisView) {
  return [...new Set(tokenize([
    hypothesis.thesis,
    hypothesis.relatedAssets.join(" "),
    hypothesis.triggers.join(" "),
  ].join(" ")))].slice(0, 18);
}

function matchesHypothesis(hypothesis: HypothesisView, event: EventSummary) {
  const text = eventText(event);
  return hypothesisTerms(hypothesis).some((term) => text.includes(term));
}

function canAttachEvidence(status: string) {
  return status === "pending" || status === "inProgress";
}

async function ensureTimelineEvidence(input: {
  event: EventSummary;
  hypothesis: HypothesisView;
  source?: EventSourceLink;
}) {
  const title = input.source?.title ?? input.event.title;
  const sourceType = input.source?.sourceType ?? "event_cluster";
  const existing = await db.query.evidence.findFirst({
    where: and(
      eq(evidence.hypothesisId, input.hypothesis.id),
      eq(evidence.eventClusterId, input.event.id),
      eq(evidence.title, title),
      eq(evidence.sourceType, sourceType),
    ),
  });

  if (existing) {
    return false;
  }

  await db.insert(evidence).values({
    id: randomUUID(),
    eventClusterId: input.event.id,
    hypothesisId: input.hypothesis.id,
    evidenceType: input.source ? evidenceTypeFor(input.source) : "news",
    sourceType,
    title,
    url: input.source?.url,
    capturedAt: input.source?.capturedAt ?? input.event.latestAt,
    gapStatus: counterPattern.test(`${title} ${input.event.summary ?? ""}`) ? "counter" : "present",
  });

  return true;
}

async function updateValidationTasksForEvidence(input: {
  event: EventSummary;
  evidenceTypes: string[];
  hypothesis: HypothesisView;
}) {
  const tasks = await listValidationTasks({ hypothesisId: input.hypothesis.id });
  const resultEvidence = input.event.sources.slice(0, 3).map((source) => (
    source.url ? `${source.title} ${source.url}` : source.title
  ));
  let updated = 0;

  for (const task of tasks) {
    if (!canAttachEvidence(task.status) || !input.evidenceTypes.includes(task.evidenceType)) {
      continue;
    }

    await updateValidationTask({
      id: task.id,
      resultEvidence,
      resultSummary: `发现关联新证据：${input.event.title}`,
      status: "evidenceAdded",
    });
    await createValidationTaskEvidenceNotification({
      eventTitle: input.event.title,
      hypothesisId: input.hypothesis.id,
      taskTitle: task.title,
    });
    updated += 1;
  }

  return updated;
}

export async function refreshHypothesisTracking() {
  const [hypotheses, events] = await Promise.all([
    listHypotheses(),
    listEventSummaries({ dateRange: "all", limit: 200 }),
  ]);
  let matchedEvents = 0;
  let evidenceWritten = 0;
  let tasksUpdated = 0;

  for (const hypothesis of hypotheses) {
    if (hypothesis.status === "archived") {
      continue;
    }

    const originEventId = hypothesis.card?.eventClusterId;
    for (const event of events) {
      if (event.id === originEventId || !matchesHypothesis(hypothesis, event)) {
        continue;
      }

      const sources = event.sources.length > 0 ? event.sources.slice(0, 3) : [undefined];
      let writtenForEvent = 0;
      for (const source of sources) {
        if (await ensureTimelineEvidence({ event, hypothesis, source })) {
          writtenForEvent += 1;
        }
      }

      if (writtenForEvent > 0) {
        matchedEvents += 1;
        evidenceWritten += writtenForEvent;
        await db.update(hypothesesTable).set({
          lastEvidenceChangeAt: new Date().toISOString(),
          updatedAt: sql`CURRENT_TIMESTAMP`,
        }).where(eq(hypothesesTable.id, hypothesis.id));
        await createNewEvidenceNotification({
          eventClusterId: event.id,
          eventTitle: event.title,
          hypothesisId: hypothesis.id,
          hypothesisThesis: hypothesis.thesis,
        });
        tasksUpdated += await updateValidationTasksForEvidence({
          event,
          evidenceTypes: sources.map((source) => source ? evidenceTypeFor(source) : "news"),
          hypothesis,
        });
      }
    }
  }

  return { evidenceWritten, matchedEvents, tasksUpdated };
}

export async function listHypothesisEvidenceTimeline(hypothesisId: string) {
  const hypothesis = await db.query.hypotheses.findFirst({
    where: eq(hypothesesTable.id, hypothesisId),
  });
  const rows = await db.query.evidence.findMany({
    where: eq(evidence.hypothesisId, hypothesisId),
  });
  const items: EvidenceTimelineItem[] = rows.map((row) => ({
    id: row.id,
    eventClusterId: row.eventClusterId,
    evidenceType: row.evidenceType,
    sourceType: row.sourceType,
    title: row.title,
    url: row.url,
    capturedAt: row.capturedAt,
    gapStatus: row.gapStatus,
  }));

  return items.sort((left, right) => Date.parse(right.capturedAt) - Date.parse(left.capturedAt))
    .concat(hypothesis ? [{
      id: `gap-price-${hypothesis.id}`,
      eventClusterId: null,
      evidenceType: "price",
      sourceType: "market",
      title: "价格证据仍需补充",
      url: null,
      capturedAt: hypothesis.updatedAt,
      gapStatus: "missing",
    }] : []);
}
