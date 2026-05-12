import type { OpportunityScoreBreakdown } from "@/lib/opportunity-types";
import type { DetectableCluster, OpportunityDetection } from "@/server/pipeline/detect-opportunity-signals";
import type { NormalizedRawItem } from "@/server/pipeline/normalize-raw-item";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function cycleTiming(cycle: string) {
  if (cycle === "oneToThree") {
    return 9;
  }

  if (cycle === "threeToTwelve") {
    return 7;
  }

  if (cycle === "now") {
    return 6;
  }

  return 3;
}

export function scoreOpportunity(input: {
  cluster: DetectableCluster;
  detection: OpportunityDetection;
  items: NormalizedRawItem[];
}): OpportunityScoreBreakdown {
  const sourceDiversity = new Set(input.items.map((item) => item.sourceType)).size;
  const sensitiveSignalCount = input.detection.sensitiveSignals.length;
  const opportunityTypeCount = input.detection.opportunityTypes.length;
  const missingEvidenceCount = input.detection.evidenceGap.missingEvidence.length;
  const reasons: string[] = [];

  const sensitivity = clamp(
    input.cluster.noveltyScore * 0.14 +
      input.cluster.priorityScore * 0.08 +
      sensitiveSignalCount * 4 +
      (sourceDiversity >= 3 ? 4 : 0),
    0,
    30,
  );

  const valuePath = clamp(
    input.cluster.conversionScore * 0.16 +
      input.cluster.assetRelevanceScore * 0.08 +
      opportunityTypeCount * 3 +
      input.detection.impactObjects.length * 1.5,
    0,
    30,
  );

  const evidenceStrength = clamp(
    input.cluster.evidenceCompletenessScore * 0.15 +
      input.cluster.sourceCredibilityScore * 0.07 +
      sourceDiversity * 2 -
      missingEvidenceCount,
    0,
    25,
  );

  const attentionTiming = clamp(
    input.cluster.userMatchScore * 0.12 +
      cycleTiming(input.cluster.cycle) +
      (input.detection.confidence === "high" ? 4 : input.detection.confidence === "medium" ? 2 : 0),
    0,
    25,
  );

  const counterEvidenceRisk = -clamp(
    (input.cluster.riskLevel === "high" ? 4 : 0) +
      (input.detection.evidenceGap.counterEvidenceMissing ? 3 : 0) +
      (input.detection.evidenceGap.priceEvidenceMissing ? 2 : 0) +
      (sourceDiversity <= 1 ? 3 : 0),
    0,
    12,
  );

  if (sensitiveSignalCount > 0) {
    reasons.push(`识别到 ${sensitiveSignalCount} 个敏感信号。`);
  }
  if (opportunityTypeCount > 0) {
    reasons.push(`匹配 ${opportunityTypeCount} 类机会方向。`);
  }
  if (sourceDiversity <= 1) {
    reasons.push("来源多样性不足，评分已扣减。");
  } else {
    reasons.push(`覆盖 ${sourceDiversity} 类来源。`);
  }
  if (input.detection.evidenceGap.priceEvidenceMissing) {
    reasons.push("缺价格证据，需验证市场是否已反映。");
  }
  if (input.detection.evidenceGap.counterEvidenceMissing) {
    reasons.push("缺反证，需补充推翻条件。");
  }
  if (input.cluster.cycle === "oneToThree" || input.cluster.cycle === "threeToTwelve") {
    reasons.push("事件窗口适合进入持续验证。");
  }

  const total = clamp(
    sensitivity + valuePath + evidenceStrength + attentionTiming + counterEvidenceRisk,
    0,
    100,
  );

  return {
    sensitivity,
    valuePath,
    evidenceStrength,
    attentionTiming,
    counterEvidenceRisk,
    total,
    reasons: [...new Set([...input.detection.reasons, ...reasons])].slice(0, 10),
  };
}
