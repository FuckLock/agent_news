import type { Cycle, Risk } from "@/lib/design-tokens";
import type { OpportunityType, SensitiveSignal } from "@/lib/opportunity-types";

export const cycleFilterValues = [
  "all",
  "now",
  "oneToThree",
  "threeToTwelve",
  "long",
] as const;
export const riskFilterValues = ["all", "low", "medium", "high"] as const;
export const dateRangeValues = ["today", "week", "all"] as const;
export const assetClassValues = [
  "all",
  "equity",
  "rates",
  "fx",
  "credit",
  "commodity",
  "crypto",
] as const;
export const evidenceFilterValues = [
  "all",
  "complete",
  "missingPrice",
  "missingPrimary",
  "missingData",
] as const;

export type CycleFilter = (typeof cycleFilterValues)[number];
export type RiskFilter = (typeof riskFilterValues)[number];
export type DateRangeFilter = (typeof dateRangeValues)[number];
export type AssetClassFilter = (typeof assetClassValues)[number];
export type EvidenceFilter = (typeof evidenceFilterValues)[number];

export type EventFilters = {
  q?: string;
  dateRange?: DateRangeFilter;
  cycle?: CycleFilter;
  risk?: RiskFilter;
  assetClass?: AssetClassFilter;
  evidence?: EvidenceFilter;
  limit?: number;
};

export type CoverageGapSummary = {
  presentEvidence: string[];
  missingEvidence: string[];
  coveredSources: string[];
  missingSources: string[];
  sourceDiversity: number;
  priceEvidenceMissing: boolean;
  counterEvidenceMissing: boolean;
  reasons: string[];
};

export type EventSourceLink = {
  id: string;
  sourceType: string;
  title: string;
  url?: string | null;
  publishedAt?: string | null;
  capturedAt: string;
  region?: string | null;
  evidenceType?: string;
};

export type EventSummary = {
  id: string;
  title: string;
  summary?: string | null;
  status: string;
  priorityScore: number;
  cycle: Cycle;
  riskLevel: Risk;
  noveltyScore: number;
  sourceCredibilityScore: number;
  evidenceCompletenessScore: number;
  assetRelevanceScore: number;
  conversionScore: number;
  userMatchScore: number;
  latestAt: string;
  sourceTypes: string[];
  evidenceTypes: string[];
  assetClasses: AssetClassFilter[];
  regions: string[];
  itemCount: number;
  coverageGap: CoverageGapSummary;
  opportunityCandidateId?: string | null;
  opportunityPriorityScore?: number;
  sensitiveSignals?: SensitiveSignal[];
  opportunityTypes?: OpportunityType[];
  valuePathSummary?: string | null;
  nextValidationActions?: string[];
  reasons: string[];
  sources: EventSourceLink[];
};

export type SourceHealthSummary = {
  total: number;
  enabled: number;
  normal: number;
  degraded: number;
  failed: number;
  unconfigured: number;
  label: string;
  degradedSources: Array<{
    name: string;
    status: string;
    reason?: string | null;
  }>;
};

export type TodayBriefing = {
  generatedAt: string;
  topEvents: EventSummary[];
  potentialLeads: EventSummary[];
  riskEvents: EventSummary[];
  followUpQuestions: string[];
  coverageGaps: string[];
  sourceStatus: SourceHealthSummary;
  disclaimer: string;
};

export const cycleLabel: Record<Cycle, string> = {
  now: "即时观察",
  oneToThree: "1-3 个月",
  threeToTwelve: "3-12 个月",
  long: "12-36 个月",
};

export const riskLabel: Record<Risk, string> = {
  low: "低风险",
  medium: "中风险",
  high: "高风险",
};

export const assetClassLabel: Record<AssetClassFilter, string> = {
  all: "全部资产",
  equity: "股票",
  rates: "利率",
  fx: "外汇",
  credit: "信用",
  commodity: "商品",
  crypto: "加密资产",
};

export const evidenceFilterLabel: Record<EvidenceFilter, string> = {
  all: "全部证据",
  complete: "证据较完整",
  missingPrice: "缺价格证据",
  missingPrimary: "缺一手证据",
  missingData: "缺数据证据",
};

export const disclaimerText =
  "本工作台仅用于学习、研究和投资假设管理，不构成投资建议。所有事件结论都需要结合一手资料、价格数据和个人风险承受能力独立验证。";
