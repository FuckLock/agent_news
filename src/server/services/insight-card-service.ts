import { migrate } from "@/db/migrate";
import { disclaimerText } from "@/lib/event-types";
import type { InsightCardView } from "@/lib/insight-card-types";
import { createStructuredResponse, getOpenAiConfigStatus } from "@/server/ai/openai-client";
import {
  buildInsightCardPrompt,
  insightCardInstructions,
} from "@/server/ai/prompts/insight-card";
import {
  insightCardJsonSchema,
  insightCardOutputSchema,
  type InsightCardOutput,
} from "@/server/ai/schemas/insight-card-schema";
import {
  findInsightCard,
  loadInsightGenerationSource,
  saveInsightCard,
  type InsightCardReference,
  type InsightGenerationSource,
} from "@/server/repositories/insight-card-repository";

const requiredEvidence = ["news", "primary", "data", "price"];
const requiredSources = ["gdelt", "rss", "youtube", "sec_edgar", "fred"];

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

  return {
    presentEvidence: hasEventGap ? presentEvidence : derivedPresentEvidence,
    missingEvidence: finalMissingEvidence,
    missingSources: hasEventGap ? missingSources : derivedMissingSources,
    priceEvidenceMissing: Boolean(record.priceEvidenceMissing) || finalMissingEvidence.includes("price"),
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

function fallbackCard(source: InsightGenerationSource, reason: string): InsightCardOutput {
  const links = sourceLinks(source);
  const title = source.event?.title ?? source.rawItems[0]?.title ?? "未命名线索";
  const summary = source.event?.summary ?? source.rawItems[0]?.summary ?? title;
  const gap = coverageGapFrom(source);

  return {
    summaryZh: `证据不足的初步摘要：${summary}`,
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
    risks: [
      "来源可能单一或存在滞后。",
      "事件可能已被市场消化。",
      disclaimerText,
    ],
    confidence: "low",
    cycle: safeCycle(source.event?.cycle),
    cycleRationale: "降级生成时沿用事件评分周期；证据不足时默认拉长观察窗口。",
    evidenceGap: gap,
    researchQuestions: [
      "是否有官方公告、监管文件或公司披露可以验证？",
      "是否有价格、成交量、利差或宏观数据能确认市场反应？",
      "是否存在反方证据或替代解释？",
    ],
    sourceLinks: links,
  };
}

function constrainSources(card: InsightCardOutput, source: InsightGenerationSource) {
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
  };
}

async function generateWithAi(source: InsightGenerationSource) {
  const response = await createStructuredResponse({
    instructions: insightCardInstructions,
    jsonSchema: insightCardJsonSchema,
    prompt: buildInsightCardPrompt(source),
    schemaName: "insight_card",
  });
  const parsed: unknown = JSON.parse(response.text);
  const card = constrainSources(insightCardOutputSchema.parse(parsed), source);

  return {
    card,
    model: response.model,
  };
}

export async function getCachedInsightCard(reference: InsightCardReference) {
  migrate();
  const status = getOpenAiConfigStatus();
  const card = await findInsightCard(reference);

  return {
    aiConfigured: status.configured,
    card,
  };
}

export async function generateInsightCard(input: InsightCardReference & { forceRefresh?: boolean }) {
  migrate();
  const reference = {
    eventClusterId: input.eventClusterId,
    manualRawItemId: input.manualRawItemId,
  };
  const status = getOpenAiConfigStatus();

  if (!input.forceRefresh) {
    const cached = await findInsightCard(reference);
    if (cached) {
      return { aiConfigured: status.configured, card: cached };
    }
  }

  const source = await loadInsightGenerationSource(reference);
  if (source.rawItems.length === 0) {
    throw new Error("Insight card requires at least one source item.");
  }

  let output: { card: InsightCardOutput; model?: string };
  let generationStatus: InsightCardView["generationStatus"] = "generated";

  if (status.configured) {
    try {
      output = await generateWithAi(source);
    } catch (error: unknown) {
      generationStatus = "degraded";
      output = {
        card: fallbackCard(source, error instanceof Error ? error.message : "AI 输出校验失败。"),
        model: status.model,
      };
    }
  } else {
    generationStatus = "degraded";
    output = {
      card: fallbackCard(source, "OPENAI_API_KEY 未配置，已生成本地降级卡片。"),
      model: status.model,
    };
  }

  const card = await saveInsightCard({
    card: output.card,
    generationStatus,
    model: output.model,
    reference,
  });

  return {
    aiConfigured: status.configured,
    card,
  };
}

export async function generateResearchQuestions(reference: InsightCardReference) {
  const result = await generateInsightCard(reference);

  return {
    aiConfigured: result.aiConfigured,
    questions: result.card?.researchQuestions ?? [],
  };
}
