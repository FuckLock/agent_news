import { migrate } from "@/db/migrate";
import {
  disclaimerText,
  type EventFilters,
  type EventSummary,
  type SourceHealthSummary,
  type TodayBriefing,
} from "@/lib/event-types";
import { statusLabel } from "@/lib/source-types";
import { listEventSummaries } from "@/server/repositories/event-query-repository";
import { listSourceSettings } from "@/server/repositories/source-settings-repository";

const evidenceLabel: Record<string, string> = {
  news: "新闻证据",
  primary: "一手证据",
  data: "数据证据",
  price: "价格证据",
  counter: "反证证据",
};

function sourceHealth(): Promise<SourceHealthSummary> {
  return listSourceSettings().then((sources) => {
    const enabled = sources.filter((source) => source.enabled);
    const normal = enabled.filter((source) => source.status === "normal").length;
    const degraded = enabled.filter((source) =>
      source.status === "degraded" || source.status === "quota_insufficient",
    ).length;
    const failed = enabled.filter((source) => source.status === "failed").length;
    const unconfigured = sources.filter((source) => !source.enabled || source.status === "unconfigured").length;
    const affectedSources = sources
      .filter((source) => source.status !== "normal")
      .map((source) => ({
        name: source.name,
        status: statusLabel[source.status],
        reason: source.degradedReason ?? source.lastFailureReason,
      }))
      .slice(0, 5);

    return {
      total: sources.length,
      enabled: enabled.length,
      normal,
      degraded,
      failed,
      unconfigured,
      label: `${normal} 个正常 · ${degraded + failed} 个降级 · ${unconfigured} 个未配置`,
      degradedSources: affectedSources,
    };
  });
}

function coverageGapLabels(events: EventSummary[]) {
  const labels = new Set<string>();

  for (const event of events) {
    for (const evidence of event.coverageGap.missingEvidence) {
      labels.add(`缺${evidenceLabel[evidence] ?? evidence}`);
    }
    if (event.coverageGap.missingSources.length > 0) {
      labels.add(`缺来源：${event.coverageGap.missingSources.slice(0, 2).join("、")}`);
    }
  }

  return [...labels].slice(0, 5);
}

function followUpQuestions(events: EventSummary[]) {
  const questions: string[] = [];

  for (const event of events) {
    if (event.coverageGap.priceEvidenceMissing) {
      questions.push(`「${event.title}」是否已经反映在相关资产价格或利差中？`);
    }
    if (event.coverageGap.missingEvidence.includes("primary")) {
      questions.push(`「${event.title}」缺少哪份公告、监管文件或公司披露作为一手验证？`);
    }
    if (event.coverageGap.missingEvidence.includes("data")) {
      questions.push(`「${event.title}」需要补充哪些宏观、行业或公司数据来验证方向？`);
    }
    if (event.coverageGap.counterEvidenceMissing) {
      questions.push(`「${event.title}」有哪些反向证据会推翻当前机会判断？`);
    }
  }

  return [...new Set(questions)].slice(0, 6);
}

function uniqueById(events: EventSummary[]) {
  const seen = new Set<string>();
  return events.filter((event) => {
    if (seen.has(event.id)) {
      return false;
    }
    seen.add(event.id);
    return true;
  });
}

export async function getEventFeed(filters: EventFilters = {}) {
  migrate();
  return listEventSummaries(filters);
}

export async function getTodayBriefing(): Promise<TodayBriefing> {
  migrate();
  const [todayEvents, status] = await Promise.all([
    listEventSummaries({ dateRange: "today", limit: 40 }),
    sourceHealth(),
  ]);
  const events = todayEvents.length > 0
    ? todayEvents
    : await listEventSummaries({ dateRange: "all", limit: 40 });
  const topEvents = events.slice(0, 5);
  const potentialLeads = uniqueById(
    events
      .filter((event) => event.cycle !== "now" || event.conversionScore >= 55)
      .sort((left, right) => right.conversionScore - left.conversionScore),
  ).slice(0, 4);
  const riskEvents = uniqueById(
    events
      .filter((event) => event.riskLevel === "high" || event.coverageGap.missingEvidence.length >= 2)
      .sort((left, right) => right.priorityScore - left.priorityScore),
  ).slice(0, 4);

  return {
    generatedAt: new Date().toISOString(),
    topEvents,
    potentialLeads,
    riskEvents,
    followUpQuestions: followUpQuestions(topEvents),
    coverageGaps: coverageGapLabels(topEvents),
    sourceStatus: status,
    disclaimer: disclaimerText,
  };
}
