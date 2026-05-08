import { calculateCoverageGap, evidenceCompletenessScore } from "@/server/pipeline/coverage-gap";
import type { NormalizedRawItem } from "@/server/pipeline/normalize-raw-item";
import { averageCredibility } from "@/server/pipeline/source-credibility";

export type EventScore = {
  priorityScore: number;
  noveltyScore: number;
  sourceCredibilityScore: number;
  evidenceCompletenessScore: number;
  assetRelevanceScore: number;
  conversionScore: number;
  userMatchScore: number;
  cycle: "now" | "oneToThree" | "threeToTwelve" | "long";
  riskLevel: "low" | "medium" | "high";
  reasons: string[];
};

const ASSET_TERMS = [
  "stock",
  "stocks",
  "oil",
  "rate",
  "rates",
  "inflation",
  "earnings",
  "revenue",
  "supply",
  "chips",
  "semiconductor",
  "energy",
  "treasury",
  "dollar",
  "bitcoin",
];

function recencyScore(items: NormalizedRawItem[]) {
  const latest = items
    .map((item) => item.publishedAt ?? item.capturedAt)
    .map((value) => new Date(value).getTime())
    .filter(Number.isFinite)
    .sort((a, b) => b - a)[0];

  if (!latest) {
    return 35;
  }

  const ageHours = Math.max(0, (Date.now() - latest) / 3_600_000);
  return Math.max(20, Math.round(100 - ageHours * 3));
}

function assetScore(items: NormalizedRawItem[]) {
  const terms = new Set(items.flatMap((item) => item.terms));
  const matches = ASSET_TERMS.filter((term) => terms.has(term)).length;
  return Math.min(100, matches * 18 + items.flatMap((item) => item.entities).length * 6);
}

function conversionCycle(items: NormalizedRawItem[], score: number): EventScore["cycle"] {
  const text = items.map((item) => item.terms.join(" ")).join(" ");

  if (/war|attack|breaking|urgent|strike|crisis/.test(text)) {
    return "now";
  }

  if (score >= 65 && /earnings|rate|oil|inflation|supply/.test(text)) {
    return "oneToThree";
  }

  if (/capex|semiconductor|policy|inventory|cycle/.test(text)) {
    return "threeToTwelve";
  }

  return "long";
}

function riskLevel(items: NormalizedRawItem[], coverageScore: number): EventScore["riskLevel"] {
  const text = items.map((item) => item.terms.join(" ")).join(" ");

  if (coverageScore < 35 || /war|fraud|default|bankruptcy|sanction/.test(text)) {
    return "high";
  }

  return coverageScore > 65 ? "low" : "medium";
}

export function scoreEvent(items: NormalizedRawItem[], userMatchScore: number): EventScore {
  const coverage = calculateCoverageGap(items);
  const credibility = averageCredibility(items);
  const completeness = evidenceCompletenessScore(coverage);
  const novelty = recencyScore(items);
  const assetRelevance = assetScore(items);
  const conversionScore = Math.round((assetRelevance + completeness + novelty) / 3);
  const priorityScore = Math.round(
    novelty * 0.2 +
      credibility.score * 0.2 +
      completeness * 0.25 +
      assetRelevance * 0.2 +
      conversionScore * 0.1 +
      userMatchScore * 0.05,
  );

  return {
    priorityScore,
    noveltyScore: novelty,
    sourceCredibilityScore: credibility.score,
    evidenceCompletenessScore: completeness,
    assetRelevanceScore: assetRelevance,
    conversionScore,
    userMatchScore,
    cycle: conversionCycle(items, conversionScore),
    riskLevel: riskLevel(items, completeness),
    reasons: [
      ...credibility.reasons,
      `覆盖 ${coverage.coveredSources.length} 类来源`,
      coverage.priceEvidenceMissing ? "缺价格证据" : "含价格证据",
      userMatchScore > 0 ? `关注匹配 ${userMatchScore}%` : "暂无关注匹配",
    ],
  };
}
