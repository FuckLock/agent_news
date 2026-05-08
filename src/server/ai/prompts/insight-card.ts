import type { InsightGenerationSource } from "@/server/repositories/insight-card-repository";

export function buildInsightCardPrompt(input: InsightGenerationSource) {
  const sources = input.rawItems.map((item) => ({
    capturedAt: item.capturedAt,
    publishedAt: item.publishedAt,
    rawItemId: item.id,
    sourceType: item.sourceType,
    summary: item.summary,
    title: item.title,
    url: item.url,
  }));

  return [
    "你是面向个人投资学习者的信息差研究助理。",
    "只基于给定 sources 生成中文结构化卡片，不允许编造 ticker、价格、财报、宏观数据或来源链接。",
    "facts 必须引用 sourceRawItemIds，且 ID 只能来自 sources.rawItemId。",
    "如果证据不足，明确写入 evidenceGap、risks 和 researchQuestions。",
    "summaryZh 必须是中文摘要，保留原始来源链接在 sourceLinks。",
    "转化周期只能从 now、oneToThree、threeToTwelve、long 中选择，并解释依据。",
    "",
    JSON.stringify({
      event: input.event
        ? {
            coverageGap: input.event.coverageGap,
            cycle: input.event.cycle,
            priorityScore: input.event.priorityScore,
            riskLevel: input.event.riskLevel,
            summary: input.event.summary,
            title: input.event.title,
          }
        : undefined,
      sources,
    }),
  ].join("\n");
}

export const insightCardInstructions = [
  "输出必须严格匹配 JSON schema。",
  "不要输出 Markdown。",
  "不要把假设写成投资建议。",
  "每条结论都要能追溯到给定 sources。",
].join("\n");
