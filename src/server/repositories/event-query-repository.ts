import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import {
  evidence,
  eventClusterItems,
  eventClusters,
  opportunityCandidates,
  rawItems,
} from "@/db/schema";
import {
  assetClassValues,
  cycleFilterValues,
  dateRangeValues,
  evidenceFilterValues,
  riskFilterValues,
  type AssetClassFilter,
  type CoverageGapSummary,
  type DateRangeFilter,
  type EventFilters,
  type EventSourceLink,
  type EventSummary,
} from "@/lib/event-types";
import {
  opportunityTypeValues,
  sensitiveSignalValues,
  type OpportunityType,
  type SensitiveSignal,
} from "@/lib/opportunity-types";
import type { Cycle, Risk } from "@/lib/design-tokens";

type ClusterRow = typeof eventClusters.$inferSelect;
type RawItemRow = typeof rawItems.$inferSelect;
type EvidenceRow = typeof evidence.$inferSelect;
type OpportunityCandidateRow = typeof opportunityCandidates.$inferSelect;

const fallbackCoverageGap: CoverageGapSummary = {
  presentEvidence: [],
  missingEvidence: [],
  coveredSources: [],
  missingSources: [],
  sourceDiversity: 0,
  priceEvidenceMissing: false,
  counterEvidenceMissing: true,
  reasons: [],
};

function isCycle(value: string): value is Cycle {
  return cycleFilterValues.includes(value as (typeof cycleFilterValues)[number]) && value !== "all";
}

function isRisk(value: string): value is Risk {
  return riskFilterValues.includes(value as (typeof riskFilterValues)[number]) && value !== "all";
}

function parseStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function parseCoverageGap(value: string): CoverageGapSummary {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return fallbackCoverageGap;
    }

    const gap = parsed as Record<string, unknown>;
    return {
      presentEvidence: parseStringArray(gap.presentEvidence),
      missingEvidence: parseStringArray(gap.missingEvidence),
      coveredSources: parseStringArray(gap.coveredSources),
      missingSources: parseStringArray(gap.missingSources),
      sourceDiversity: typeof gap.sourceDiversity === "number" ? gap.sourceDiversity : 0,
      priceEvidenceMissing: Boolean(gap.priceEvidenceMissing),
      counterEvidenceMissing: gap.counterEvidenceMissing !== false,
      reasons: parseStringArray(gap.reasons),
    };
  } catch {
    return fallbackCoverageGap;
  }
}

function parseCandidateStrings(value: string) {
  try {
    return parseStringArray(JSON.parse(value) as unknown);
  } catch {
    return [];
  }
}

function parseCandidateSignals(value: string): SensitiveSignal[] {
  const allowed = new Set<string>(sensitiveSignalValues);
  return parseCandidateStrings(value).filter((item): item is SensitiveSignal => allowed.has(item));
}

function parseCandidateTypes(value: string): OpportunityType[] {
  const allowed = new Set<string>(opportunityTypeValues);
  return parseCandidateStrings(value).filter((item): item is OpportunityType => allowed.has(item));
}

function parseValuePathSummary(value: string) {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return undefined;
    }

    const path = parsed as Record<string, unknown>;
    return typeof path.transmission === "string" ? path.transmission : undefined;
  } catch {
    return undefined;
  }
}

function parseValidationActionLabels(value: string) {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          return undefined;
        }
        const action = item as Record<string, unknown>;
        return typeof action.queryAction === "string" ? action.queryAction : undefined;
      })
      .filter((item): item is string => Boolean(item));
  } catch {
    return [];
  }
}

function timestamp(value?: string | null) {
  if (!value) {
    return 0;
  }

  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function latestTimestamp(items: RawItemRow[], cluster: ClusterRow) {
  return Math.max(
    timestamp(cluster.updatedAt),
    timestamp(cluster.createdAt),
    ...items.map((item) => Math.max(timestamp(item.publishedAt), timestamp(item.capturedAt))),
  );
}

function unique(values: Array<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

function inferAssetClasses(text: string): AssetClassFilter[] {
  const lower = text.toLowerCase();
  const matches: AssetClassFilter[] = [];
  const tests: Array<[AssetClassFilter, RegExp]> = [
    ["equity", /stock|equity|share|earnings|revenue|margin|semiconductor|sec_edgar|nasdaq|nyse|美股|股票/],
    ["rates", /rate|yield|treasury|fed|fomc|inflation|cpi|ppi|fred|bond|利率|国债|通胀/],
    ["fx", /fx|forex|currency|dollar|usd|eur|yen|yuan|exchange|汇率|美元|日元|欧元/],
    ["credit", /credit|spread|default|debt|loan|high yield|bankruptcy|信用|债务|违约/],
    ["commodity", /oil|gas|lng|copper|gold|wheat|energy|commodity|brent|wti|原油|黄金|铜|能源/],
    ["crypto", /crypto|bitcoin|ethereum|btc|eth|stablecoin|加密|比特币|以太坊/],
  ];

  for (const [assetClass, pattern] of tests) {
    if (pattern.test(lower)) {
      matches.push(assetClass);
    }
  }

  return matches.length > 0 ? [...new Set(matches)] : ["equity"];
}

function toSourceLink(item: RawItemRow, evidences: EvidenceRow[]): EventSourceLink {
  const matchedEvidence = evidences.find(
    (entry) => entry.title === item.title && entry.sourceType === item.sourceType,
  );

  return {
    id: item.id,
    sourceType: item.sourceType,
    title: item.title,
    url: item.url,
    publishedAt: item.publishedAt,
    capturedAt: item.capturedAt,
    region: item.region,
    evidenceType: matchedEvidence?.evidenceType,
  };
}

function textForEvent(event: EventSummary) {
  return [
    event.title,
    event.summary,
    event.cycle,
    event.riskLevel,
    event.sourceTypes.join(" "),
    event.evidenceTypes.join(" "),
    event.regions.join(" "),
    event.assetClasses.join(" "),
    event.sources.map((source) => `${source.title} ${source.sourceType}`).join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function isInDateRange(latestAt: string, dateRange: DateRangeFilter) {
  if (dateRange === "all") {
    return true;
  }

  const value = timestamp(latestAt);
  if (!value) {
    return false;
  }

  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (dateRange === "week") {
    start.setDate(start.getDate() - 6);
  }

  return value >= start.getTime();
}

function matchesEvidenceFilter(event: EventSummary, filter: EventFilters["evidence"]) {
  if (!filter || filter === "all") {
    return true;
  }

  if (filter === "complete") {
    return event.coverageGap.missingEvidence.length === 0;
  }

  const missing = new Set(event.coverageGap.missingEvidence);
  return (
    (filter === "missingPrice" && event.coverageGap.priceEvidenceMissing) ||
    (filter === "missingPrimary" && missing.has("primary")) ||
    (filter === "missingData" && missing.has("data"))
  );
}

function normalizeFilters(filters: EventFilters): Required<EventFilters> {
  return {
    q: filters.q?.trim() ?? "",
    dateRange: dateRangeValues.includes(filters.dateRange ?? "today") ? filters.dateRange ?? "today" : "today",
    cycle: cycleFilterValues.includes(filters.cycle ?? "all") ? filters.cycle ?? "all" : "all",
    risk: riskFilterValues.includes(filters.risk ?? "all") ? filters.risk ?? "all" : "all",
    assetClass: assetClassValues.includes(filters.assetClass ?? "all")
      ? filters.assetClass ?? "all"
      : "all",
    evidence: evidenceFilterValues.includes(filters.evidence ?? "all") ? filters.evidence ?? "all" : "all",
    limit: Math.min(Math.max(filters.limit ?? 50, 1), 200),
  };
}

export async function listEventSummaries(filters: EventFilters = {}): Promise<EventSummary[]> {
  const normalized = normalizeFilters(filters);
  const [clusters, links, items, evidences, candidates] = await Promise.all([
    db.select().from(eventClusters).orderBy(desc(eventClusters.priorityScore)).limit(300),
    db.select().from(eventClusterItems),
    db.select().from(rawItems),
    db.select().from(evidence),
    db.select().from(opportunityCandidates).orderBy(desc(opportunityCandidates.priorityScore)),
  ]);

  const itemsById = new Map(items.map((item) => [item.id, item]));
  const linksByCluster = new Map<string, RawItemRow[]>();
  const evidenceByCluster = new Map<string, EvidenceRow[]>();
  const candidateByCluster = new Map<string, OpportunityCandidateRow>();

  for (const link of links) {
    const item = itemsById.get(link.rawItemId);
    if (!item) {
      continue;
    }

    const existing = linksByCluster.get(link.eventClusterId) ?? [];
    existing.push(item);
    linksByCluster.set(link.eventClusterId, existing);
  }

  for (const entry of evidences) {
    if (!entry.eventClusterId) {
      continue;
    }

    const existing = evidenceByCluster.get(entry.eventClusterId) ?? [];
    existing.push(entry);
    evidenceByCluster.set(entry.eventClusterId, existing);
  }

  for (const candidate of candidates) {
    if (!candidate.eventClusterId || candidate.status === "ignored" || candidateByCluster.has(candidate.eventClusterId)) {
      continue;
    }
    candidateByCluster.set(candidate.eventClusterId, candidate);
  }

  return clusters
    .map((cluster) => {
      const linkedItems = linksByCluster.get(cluster.id) ?? [];
      const linkedEvidence = evidenceByCluster.get(cluster.id) ?? [];
      const latestAt = new Date(latestTimestamp(linkedItems, cluster)).toISOString();
      const sourceLinks = linkedItems
        .sort((left, right) => timestamp(right.capturedAt) - timestamp(left.capturedAt))
        .map((item) => toSourceLink(item, linkedEvidence));
      const evidenceTypes = unique(linkedEvidence.map((entry) => entry.evidenceType));
      const sourceTypes = unique([
        ...linkedItems.map((item) => item.sourceType),
        ...linkedEvidence.map((entry) => entry.sourceType),
      ]);
      const combinedText = [
        cluster.title,
        cluster.summary,
        linkedItems.map((item) => `${item.title} ${item.summary ?? ""} ${item.sourceType}`).join(" "),
      ].join(" ");
      const coverageGap = parseCoverageGap(cluster.coverageGapJson);
      const candidate = candidateByCluster.get(cluster.id);

      return {
        id: cluster.id,
        title: cluster.title,
        summary: cluster.summary,
        status: cluster.status,
        priorityScore: cluster.priorityScore,
        cycle: isCycle(cluster.cycle) ? cluster.cycle : "now",
        riskLevel: isRisk(cluster.riskLevel) ? cluster.riskLevel : "medium",
        noveltyScore: cluster.noveltyScore,
        sourceCredibilityScore: cluster.sourceCredibilityScore,
        evidenceCompletenessScore: cluster.evidenceCompletenessScore,
        assetRelevanceScore: cluster.assetRelevanceScore,
        conversionScore: cluster.conversionScore,
        userMatchScore: cluster.userMatchScore,
        latestAt,
        sourceTypes,
        evidenceTypes,
        assetClasses: inferAssetClasses(`${combinedText} ${sourceTypes.join(" ")}`),
        regions: unique(linkedItems.map((item) => item.region)),
        itemCount: linkedItems.length,
        coverageGap,
        opportunityCandidateId: candidate?.id ?? null,
        opportunityPriorityScore: candidate?.priorityScore,
        sensitiveSignals: candidate ? parseCandidateSignals(candidate.sensitiveSignalsJson) : undefined,
        opportunityTypes: candidate ? parseCandidateTypes(candidate.opportunityTypesJson) : undefined,
        valuePathSummary: candidate ? parseValuePathSummary(candidate.valuePathJson) : undefined,
        nextValidationActions: candidate ? parseValidationActionLabels(candidate.nextValidationActionsJson) : undefined,
        reasons: coverageGap.reasons,
        sources: sourceLinks,
      } satisfies EventSummary;
    })
    .filter((event) => {
      const search = normalized.q.toLowerCase();
      return (
        (!search || textForEvent(event).includes(search)) &&
        isInDateRange(event.latestAt, normalized.dateRange) &&
        (normalized.cycle === "all" || event.cycle === normalized.cycle) &&
        (normalized.risk === "all" || event.riskLevel === normalized.risk) &&
        (normalized.assetClass === "all" || event.assetClasses.includes(normalized.assetClass)) &&
        matchesEvidenceFilter(event, normalized.evidence)
      );
    })
    .slice(0, normalized.limit);
}
