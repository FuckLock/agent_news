export const connectorTypes = [
  "gdelt",
  "rss",
  "manual",
  "youtube",
  "sec_edgar",
  "fred",
] as const;

export const connectorStatusValues = [
  "normal",
  "unconfigured",
  "degraded",
  "failed",
  "quota_insufficient",
] as const;

export const credentialKinds = ["api_key", "user_agent"] as const;

export type ConnectorType = (typeof connectorTypes)[number];
export type ConnectorStatus = (typeof connectorStatusValues)[number];
export type CredentialKind = (typeof credentialKinds)[number];

export type SourceConfig = {
  rssUrls: string[];
  keywords: string[];
  regions: string[];
  languages: string[];
  industries: string[];
  assetClasses: string[];
};

export type SourceBudgetSettings = {
  dailyLimit: number;
  remainingToday: number;
  minimumRefreshIntervalMinutes: number;
  resetAt?: string | null;
};

export type SourceCredentialSummary = {
  credentialKind: CredentialKind;
  label: string;
  configured: boolean;
  maskedValue?: string;
};

export type SourceSettings = {
  id: string;
  connectorType: ConnectorType;
  name: string;
  enabled: boolean;
  status: ConnectorStatus;
  refreshFrequencyMinutes: number;
  config: SourceConfig;
  budget: SourceBudgetSettings;
  credential?: SourceCredentialSummary;
  failureCount: number;
  lastSuccessAt?: string | null;
  lastFailureAt?: string | null;
  lastFailureReason?: string | null;
  degradedReason?: string | null;
};

export const emptySourceConfig: SourceConfig = {
  rssUrls: [],
  keywords: [],
  regions: [],
  languages: [],
  industries: [],
  assetClasses: [],
};

export const credentialRequirements: Partial<
  Record<ConnectorType, { credentialKind: CredentialKind; label: string }>
> = {
  youtube: { credentialKind: "api_key", label: "YouTube Data API Key" },
  sec_edgar: { credentialKind: "user_agent", label: "SEC EDGAR User-Agent" },
  fred: { credentialKind: "api_key", label: "FRED API Key" },
};

export const connectorDisplay: Record<
  ConnectorType,
  { name: string; summary: string; budgetHint: string }
> = {
  gdelt: {
    name: "GDELT DOC 2.0",
    summary: "无需 Key · 关键词、地区、语言、时间范围",
    budgetHint: "失败后跳过本源，继续生成简报。",
  },
  rss: {
    name: "RSS Feeds",
    summary: "支持 RSS URL、关键词过滤和站点级预算",
    budgetHint: "适合公告、研究博客、央行和行业新闻源。",
  },
  manual: {
    name: "Manual Links",
    summary: "手动粘贴新闻、公告、YouTube 或研究链接",
    budgetHint: "无需采集预算，用于补充一手链接。",
  },
  youtube: {
    name: "YouTube Metadata",
    summary: "按关键词读取标题、频道、发布时间和描述",
    budgetHint: "接近配额时降低刷新频率或等待次日重置。",
  },
  sec_edgar: {
    name: "SEC EDGAR",
    summary: "Company submissions / company facts",
    budgetHint: "User-Agent 必填；仅用于美股公司一手文件验证。",
  },
  fred: {
    name: "FRED Macro Series",
    summary: "默认指标覆盖利率、通胀、就业、能源",
    budgetHint: "用于宏观证据补全和假设验证。",
  },
};

export const statusLabel: Record<ConnectorStatus, string> = {
  normal: "正常",
  unconfigured: "未配置",
  degraded: "降级",
  failed: "失败",
  quota_insufficient: "配额不足",
};

export function isConnectorType(value: string): value is ConnectorType {
  return connectorTypes.includes(value as ConnectorType);
}

export function isConnectorStatus(value: string): value is ConnectorStatus {
  return connectorStatusValues.includes(value as ConnectorStatus);
}
