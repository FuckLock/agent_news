import type { AssetClassFilter, DateRangeFilter } from "@/lib/event-types";
import type { OpportunityType, SensitiveSignal } from "@/lib/opportunity-types";

export const scanTaskStatusValues = [
  "enabled",
  "paused",
  "degraded",
  "failed",
] as const;

export const scanTaskTemplateValues = [
  "globalPolicyFunding",
  "crossMarketAnomaly",
  "companyAnnouncements",
  "industrySupplyDemand",
  "custom",
] as const;

export const scanTaskSourceValues = [
  "gdelt",
  "rss",
  "customRss",
  "manualLink",
  "youtubeMetadata",
  "secEdgar",
  "fred",
  "v2SourceReference",
] as const;

export const scanTaskOutputFieldValues = [
  "candidateTitle",
  "sensitiveSignals",
  "opportunityTypes",
  "scoreBreakdown",
  "valuePath",
  "evidenceGap",
  "nextValidationActions",
] as const;

export type ScanTaskStatus = (typeof scanTaskStatusValues)[number];
export type ScanTaskTemplate = (typeof scanTaskTemplateValues)[number];
export type ScanTaskSource = (typeof scanTaskSourceValues)[number];
export type ScanTaskOutputField = (typeof scanTaskOutputFieldValues)[number];

export const scanTaskStatusLabel: Record<ScanTaskStatus, string> = {
  enabled: "运行中",
  paused: "已停用",
  degraded: "降级",
  failed: "失败",
};

export const scanTaskTemplateLabel: Record<ScanTaskTemplate, string> = {
  globalPolicyFunding: "全球政策资金 + 产业链机会",
  crossMarketAnomaly: "跨市场价格异常",
  companyAnnouncements: "公司公告与资本开支",
  industrySupplyDemand: "行业供需异常",
  custom: "自定义扫描任务",
};

export const scanTaskSourceLabel: Record<ScanTaskSource, string> = {
  gdelt: "GDELT 新闻",
  rss: "已配置 RSS",
  customRss: "自定义 RSS",
  manualLink: "手动线索",
  youtubeMetadata: "YouTube 元数据",
  secEdgar: "SEC EDGAR",
  fred: "FRED 宏观数据",
  v2SourceReference: "V2 来源标签",
};

export const scanTaskOutputFieldLabel: Record<ScanTaskOutputField, string> = {
  candidateTitle: "机会标题",
  sensitiveSignals: "敏感信号",
  opportunityTypes: "机会类型",
  scoreBreakdown: "优先级评分",
  valuePath: "价值转化路径",
  evidenceGap: "证据与反证",
  nextValidationActions: "下一步验证动作",
};

export type ScanTaskRule = {
  sensitiveSignals: SensitiveSignal[];
  requiredKeywords: string[];
  excludedKeywords: string[];
  minimumSourceCount: number;
};

export type ScanTaskAutomationStep = {
  order: number;
  label: string;
  action:
    | "collect"
    | "cluster"
    | "detectSignals"
    | "score"
    | "generateCandidate";
};

export type ScanTaskCoverageGap = {
  missingSources: string[];
  reasons: string[];
};

export type ScanTaskConfig = {
  id: string;
  name: string;
  description?: string | null;
  enabled: boolean;
  status: ScanTaskStatus;
  template: ScanTaskTemplate;
  keywords: string[];
  entityIds: string[];
  regions: string[];
  languages: string[];
  assetClasses: Exclude<AssetClassFilter, "all">[];
  dateRange: DateRangeFilter;
  sources: ScanTaskSource[];
  opportunityTypes: OpportunityType[];
  rules: ScanTaskRule;
  automationFlow: ScanTaskAutomationStep[];
  outputFields: ScanTaskOutputField[];
  refreshFrequencyMinutes: number;
  dailyBudget: number;
  lastRunAt?: string | null;
  nextRunAt?: string | null;
  coverageGap: ScanTaskCoverageGap;
  lastFailureReason?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ScanTaskTemplateConfig = Omit<
  ScanTaskConfig,
  "id" | "createdAt" | "updatedAt" | "lastRunAt" | "nextRunAt" | "coverageGap" | "lastFailureReason"
>;
