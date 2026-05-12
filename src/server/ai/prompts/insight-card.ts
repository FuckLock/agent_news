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
    "你是面向个人投资学习者的机会研究员。",
    "只基于给定 opportunity、event 和 sources 生成中文结构化机会解读卡片，不允许编造 ticker、价格、财报、宏观数据或来源链接。",
    "facts 必须引用 sourceRawItemIds，且 ID 只能来自 sources.rawItemId。",
    "如果证据不足，明确写入 evidenceGap、evidenceMatrix、counterEvidence、risks、nextValidationActions 和 validationTaskDrafts。",
    "valuePath 必须说明信息如何传导到资产、行业、需求、内容、工具或服务机会；noTradeInstruction 必须为 true。",
    "scoreBreakdown 必须和 opportunity.score 对齐；不要把分数解释成收益概率。",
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
      opportunity: input.opportunity,
      sources,
    }),
  ].join("\n");
}

export const insightCardInstructions = [
  "输出必须严格匹配 JSON schema。",
  "不要输出 Markdown。",
  "不要把假设写成投资建议。",
  "不要输出买入、卖出、仓位、目标价或收益承诺。",
  "每条结论都要能追溯到给定 sources。",
  "验证任务草案只能围绕补一手来源、数据证据、价格反馈或反证条件。",
].join("\n");
