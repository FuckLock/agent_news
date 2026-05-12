import { disclaimerText } from "@/lib/event-types";
import type { InsightCardOutput } from "@/server/ai/schemas/insight-card-schema";
import type { InsightGenerationSource } from "@/server/repositories/insight-card-repository";
import type { OpportunityValidationAction } from "@/lib/opportunity-types";
import type { ValidationEvidenceType } from "@/lib/validation-task-types";

const requiredEvidence = ["news", "primary", "data", "price"];
const requiredSources = ["gdelt", "rss", "youtube", "sec_edgar", "fred"];
const defaultReviewAt = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

type CardValidationAction = InsightCardOutput["nextValidationActions"][number];
type CardValidationDraft = InsightCardOutput["validationTaskDrafts"][number];
type CardSourceTrace = InsightCardOutput["sourceTrace"][number];

function safeCycle(value?: string) {
  return value === "now" ||
    value === "oneToThree" ||
    value === "threeToTwelve" ||
    value === "long"
    ? value
    : "long";
}

function stringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function evidenceTypeFromRawItem(item: { mediaType: string; sourceType: string }) {
  if (item.sourceType === "sec_edgar" || item.mediaType === "filing") {
    return "primary";
  }
  if (item.sourceType === "fred" || item.mediaType === "data") {
    return "data";
  }
  return "news";
}

function coverageGapFrom(source: InsightGenerationSource): InsightCardOutput["evidenceGap"] {
  if (source.opportunity) {
    return source.opportunity.evidenceGap;
  }

  const gap = source.event?.coverageGap;
  const record = gap && typeof gap === "object" && !Array.isArray(gap)
    ? gap as Record<string, unknown>
    : {};
  const hasEventGap = Boolean(source.event);
  const presentEvidence = stringArray(record.presentEvidence);
  const missingEvidence = stringArray(record.missingEvidence);
  const missingSources = stringArray(record.missingSources);
  const derivedPresentEvidence = [...new Set<string>(source.rawItems.map(evidenceTypeFromRawItem))];
  const derivedMissingEvidence = requiredEvidence.filter(
    (item) => !derivedPresentEvidence.includes(item),
  );
  const coveredSources = new Set(source.rawItems.map((item) => item.sourceType));
  const derivedMissingSources = requiredSources.filter((item) => !coveredSources.has(item));
  const finalMissingEvidence = hasEventGap ? missingEvidence : derivedMissingEvidence;
  const counterEvidenceMissing = record.counterEvidenceMissing !== false;

  return {
    presentEvidence: hasEventGap ? presentEvidence : derivedPresentEvidence,
    missingEvidence: counterEvidenceMissing
      ? [...new Set([...finalMissingEvidence, "counter"])]
      : finalMissingEvidence,
    missingSources: hasEventGap ? missingSources : derivedMissingSources,
    priceEvidenceMissing: Boolean(record.priceEvidenceMissing) || finalMissingEvidence.includes("price"),
    counterEvidenceMissing,
    note: finalMissingEvidence.length > 0
      ? "当前结论仍缺少关键证据，不能作为投资建议。"
      : "当前证据覆盖度较好，但仍需要复核来源和市场消化程度。",
  };
}

function sourceLinks(source: InsightGenerationSource) {
  return source.rawItems.map((item) => ({
    rawItemId: item.id,
    sourceType: item.sourceType,
    title: item.title,
    url: item.url,
  }));
}

function validationEvidenceType(value: string): ValidationEvidenceType {
  if (["news", "primary", "data", "price", "manual"].includes(value)) {
    return value as ValidationEvidenceType;
  }
  return "counterEvidence";
}

function validationActionsFrom(gap: InsightCardOutput["evidenceGap"], title: string): CardValidationAction[] {
  const actions: CardValidationAction[] = [];
  const reviewAt = defaultReviewAt();
  const add = (evidenceType: ValidationEvidenceType, targetSources: string[], queryAction: string, completionCriteria: string) => {
    actions.push({ completionCriteria, evidenceType, queryAction, reviewAt, targetSources });
  };

  if (gap.missingEvidence.includes("primary")) {
    add("primary", ["SEC EDGAR", "公司公告", "监管公告"], `补充「${title}」的一手来源。`, "找到可引用的一手来源，或确认 V1 来源边界内暂无。");
  }
  if (gap.missingEvidence.includes("data")) {
    add("data", ["FRED", "行业数据", "公司数据"], "补充能验证方向的原始数据。", "至少记录一个可复核数据点，或标记为 V2 数据源需求。");
  }
  if (gap.priceEvidenceMissing) {
    add("price", ["市场价格", "ETF 表现", "成交量"], "验证价格、利差或成交量是否已经反映该线索。", "记录价格方向、时间窗口和是否已被消化。");
  }
  if (gap.counterEvidenceMissing) {
    add("counterEvidence", ["反向关键词检索", "官方澄清", "主流媒体"], "寻找能削弱或推翻当前机会判断的反证。", "至少记录一个反证条件，或说明未找到的搜索边界。");
  }

  return actions.length > 0 ? actions.slice(0, 4) : [{
    completionCriteria: "确认是否保存为假设或继续观察。",
    evidenceType: "manual",
    queryAction: "人工复核机会路径和风险。",
    reviewAt,
    targetSources: ["人工复核"],
  }];
}

function cardActionsFrom(actions: OpportunityValidationAction[]): CardValidationAction[] {
  return actions.map((action) => ({
    completionCriteria: action.completionCriteria,
    evidenceType: validationEvidenceType(action.evidenceType),
    queryAction: action.queryAction,
    reviewAt: action.reviewAt ?? null,
    targetSources: action.targetSources,
  }));
}

function cardTraceFrom(sourceTrace: NonNullable<InsightGenerationSource["opportunity"]>["sourceTrace"]): CardSourceTrace[] {
  return sourceTrace.map((item) => ({
    capturedAt: item.capturedAt ?? null,
    rawItemId: item.rawItemId ?? null,
    sourceClass: item.sourceClass ?? null,
    sourceType: item.sourceType,
    title: item.title,
    url: item.url ?? null,
  }));
}

function cardDraftsFrom(actions: CardValidationAction[], title: string): CardValidationDraft[] {
  return actions.map((action) => ({
    completionCriteria: action.completionCriteria,
    evidenceType: action.evidenceType,
    queryAction: action.queryAction,
    reviewAt: action.reviewAt ?? null,
    targetSources: action.targetSources,
    title: `${title} · ${action.evidenceType}`,
  }));
}

function evidenceMatrixFrom(source: InsightGenerationSource, gap: InsightCardOutput["evidenceGap"]): InsightCardOutput["evidenceMatrix"] {
  const counts = new Map<string, number>();
  for (const item of source.rawItems) {
    const evidenceType = evidenceTypeFromRawItem(item);
    counts.set(evidenceType, (counts.get(evidenceType) ?? 0) + 1);
  }

  return [...new Set([...gap.presentEvidence, ...gap.missingEvidence])].map((evidenceType) => ({
    evidenceType,
    note: gap.missingEvidence.includes(evidenceType) ? "待验证" : "已有来源支持",
    sourceCount: counts.get(evidenceType) ?? 0,
    status: gap.missingEvidence.includes(evidenceType) ? "missing" : "present",
  }));
}

function sourceTraceFrom(source: InsightGenerationSource): InsightCardOutput["sourceTrace"] {
  return source.rawItems.slice(0, 8).map((item) => ({
    capturedAt: item.capturedAt,
    rawItemId: item.id,
    sourceClass: null,
    sourceType: item.sourceType,
    title: item.title,
    url: item.url,
  }));
}

export function buildFallbackInsightCard(
  source: InsightGenerationSource,
  reason: string,
): InsightCardOutput {
  const links = sourceLinks(source);
  const title = source.opportunity?.title ?? source.event?.title ?? source.rawItems[0]?.title ?? "未命名线索";
  const summary = source.opportunity?.summary ?? source.event?.summary ?? source.rawItems[0]?.summary ?? title;
  const gap = coverageGapFrom(source);
  const nextValidationActions = source.opportunity
    ? cardActionsFrom(source.opportunity.nextValidationActions)
    : validationActionsFrom(gap, title);
  const scoreBreakdown = source.opportunity?.score ?? {
    attentionTiming: 0,
    counterEvidenceRisk: -8,
    evidenceStrength: 0,
    reasons: [reason],
    sensitivity: 0,
    total: Math.min(source.event?.priorityScore ?? 35, 50),
    valuePath: 0,
  };
  const valuePath = source.opportunity?.valuePath ?? {
    fromEvent: title,
    impactedObjects: source.opportunity?.impactObjects ?? ["待验证对象"],
    noTradeInstruction: true as const,
    possibleOutcomes: ["形成待验证研究假设，而不是交易指令。"],
    transmission: "证据不足，只能先记录可能影响路径，后续需补充一手、数据、价格和反证。",
  };

  return {
    title,
    summaryZh: `证据不足的初步摘要：${summary}`,
    sensitiveSignals: source.opportunity?.sensitiveSignals ?? ["anomalyHeat"],
    opportunityTypes: source.opportunity?.opportunityTypes ?? ["learningLead"],
    impactObjects: source.opportunity?.impactObjects ?? valuePath.impactedObjects,
    facts: links.slice(0, 4).map((link) => ({
      claim: `${link.sourceType} 来源记录了：${link.title}`,
      sourceRawItemIds: [link.rawItemId],
    })),
    inferences: [{
      confidence: "low",
      reasoning: reason,
      statement: "当前只能形成待验证线索，尚不足以支持明确投资判断。",
    }],
    hypotheses: [{
      relatedAssets: [],
      thesis: `${title} 可能影响相关资产，但需要一手资料、数据和价格证据验证。`,
      validationSignals: ["补充一手来源", "检查宏观或行业数据", "观察相关资产价格是否已反映"],
    }],
    risks: ["来源可能单一或存在滞后。", "事件可能已被市场消化。", disclaimerText],
    confidence: "low",
    cycle: safeCycle(source.event?.cycle),
    cycleRationale: "降级生成时沿用事件评分周期；证据不足时默认拉长观察窗口。",
    evidenceGap: gap,
    evidenceMatrix: evidenceMatrixFrom(source, gap),
    nextValidationActions,
    counterEvidence: source.opportunity?.counterEvidence ?? [{
      condition: "缺少明确反证搜索记录。",
      evidenceNeeded: "补充官方澄清、反向数据或主流媒体反向报道。",
      riskImpact: "medium",
    }],
    researchQuestions: [
      "是否有官方公告、监管文件或公司披露可以验证？",
      "是否有价格、成交量、利差或宏观数据能确认市场反应？",
      "是否存在反方证据或替代解释？",
    ],
    scoreBreakdown,
    sourceLinks: links,
    sourceTrace: source.opportunity ? cardTraceFrom(source.opportunity.sourceTrace) : sourceTraceFrom(source),
    validationTaskDrafts: cardDraftsFrom(nextValidationActions, title),
    valuePath,
  };
}

export function constrainInsightCardSources(
  card: InsightCardOutput,
  source: InsightGenerationSource,
) {
  const allowedIds = new Set(source.rawItems.map((item) => item.id));
  const facts = card.facts
    .map((fact) => ({
      ...fact,
      sourceRawItemIds: fact.sourceRawItemIds.filter((id) => allowedIds.has(id)),
    }))
    .filter((fact) => fact.sourceRawItemIds.length > 0);

  if (facts.length === 0) {
    throw new Error("AI output did not cite existing sources.");
  }

  return {
    ...card,
    facts,
    sourceLinks: sourceLinks(source),
    sourceTrace: card.sourceTrace.length > 0 ? card.sourceTrace : sourceTraceFrom(source),
  };
}
