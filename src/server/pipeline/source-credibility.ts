import type { NormalizedRawItem } from "@/server/pipeline/normalize-raw-item";

export type SourceCredibility = {
  sourceClass: "official" | "mainstream" | "self_media" | "aggregator" | "manual" | "data";
  score: number;
  reason: string;
};

const MAINSTREAM_HOSTS = [
  "reuters.com",
  "apnews.com",
  "bloomberg.com",
  "cnbc.com",
  "wsj.com",
  "ft.com",
  "nytimes.com",
];

export function classifySourceCredibility(item: NormalizedRawItem): SourceCredibility {
  if (item.sourceType === "sec_edgar") {
    return { sourceClass: "official", score: 95, reason: "SEC EDGAR 一手文件" };
  }

  if (item.sourceType === "fred") {
    return { sourceClass: "data", score: 90, reason: "FRED 宏观数据" };
  }

  if (item.sourceType === "gdelt") {
    return { sourceClass: "aggregator", score: 62, reason: "GDELT 聚合新闻" };
  }

  if (item.sourceType === "manual") {
    return { sourceClass: "manual", score: 55, reason: "用户手动添加" };
  }

  if (item.sourceType === "youtube") {
    return { sourceClass: "self_media", score: 45, reason: "YouTube 元数据线索" };
  }

  if (item.sourceHost && MAINSTREAM_HOSTS.some((host) => item.sourceHost?.endsWith(host))) {
    return { sourceClass: "mainstream", score: 72, reason: "主流媒体来源" };
  }

  return { sourceClass: "aggregator", score: 58, reason: "RSS 或其他聚合来源" };
}

export function averageCredibility(items: NormalizedRawItem[]) {
  if (items.length === 0) {
    return { score: 0, reasons: [] };
  }

  const entries = items.map(classifySourceCredibility);
  return {
    score: Math.round(entries.reduce((sum, entry) => sum + entry.score, 0) / entries.length),
    reasons: [...new Set(entries.map((entry) => entry.reason))],
  };
}
