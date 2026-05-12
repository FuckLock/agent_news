export const watchTargetTypes = [
  "country",
  "industry",
  "company",
  "etf",
  "commodity",
  "crypto",
  "keyword",
] as const;

export type WatchTargetType = (typeof watchTargetTypes)[number];

export type WatchTargetView = {
  id: string;
  targetType: WatchTargetType;
  label: string;
  priority: number;
  reason?: string | null;
  keywords: string[];
  matchCount: number;
  recentMatches: Array<{
    id: string;
    priorityScore: number;
    title: string;
  }>;
  createdAt: string;
  updatedAt: string;
};

export const watchTargetTypeLabel: Record<WatchTargetType, string> = {
  company: "公司",
  commodity: "商品",
  country: "国家",
  crypto: "加密资产",
  etf: "ETF",
  industry: "行业",
  keyword: "关键词",
};
