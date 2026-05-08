import { assetClassLabel, cycleLabel, riskLabel, type EventSummary, type TodayBriefing } from "@/lib/event-types";
import { hypothesisStatusLabel, type HypothesisView } from "@/lib/hypothesis-types";

function lineItems(values: string[]) {
  return values.length > 0 ? values.map((value) => `- ${value}`).join("\n") : "- 无";
}

function eventBlock(event: EventSummary) {
  const links = event.sources.map((source) => source.url ? `[${source.title}](${source.url})` : source.title);
  return [
    `### ${event.title}`,
    "",
    `- 周期：${cycleLabel[event.cycle]}`,
    `- 风险：${riskLabel[event.riskLevel]}`,
    `- 优先级：${event.priorityScore}`,
    `- 关注匹配：${event.userMatchScore}%`,
    `- 资产类别：${event.assetClasses.map((item) => assetClassLabel[item]).join("、") || "未识别"}`,
    `- 缺失证据：${event.coverageGap.missingEvidence.join("、") || "无"}`,
    "",
    event.summary ?? "暂无摘要。",
    "",
    "**来源链接**",
    lineItems(links),
  ].join("\n");
}

function hypothesisBlock(hypothesis: HypothesisView) {
  const sourceLinks = hypothesis.card?.sourceLinks.map((source) =>
    source.url ? `[${source.title}](${source.url})` : source.title,
  ) ?? [];
  const reviews = hypothesis.reviews.map((review) =>
    `${review.createdAt}: ${hypothesisStatusLabel[review.nextStatus]} - ${review.note ?? "未填写说明"}`,
  );

  return [
    `### ${hypothesis.thesis}`,
    "",
    `- 状态：${hypothesisStatusLabel[hypothesis.status]}`,
    `- 周期：${cycleLabel[hypothesis.cycle]}`,
    `- 置信度：${hypothesis.confidence}`,
    `- 复盘日期：${hypothesis.reviewAt ?? "未设置"}`,
    "",
    hypothesis.summaryZh ?? "暂无摘要。",
    "",
    "**验证指标**",
    lineItems(hypothesis.triggers),
    "",
    "**风险**",
    lineItems(hypothesis.risks),
    "",
    "**复盘记录**",
    lineItems(reviews),
    "",
    "**来源链接**",
    lineItems(sourceLinks),
  ].join("\n");
}

export function briefingToMarkdown(briefing: TodayBriefing, requestedDate: string) {
  return [
    `# Global Alpha Radar 今日简报导出`,
    "",
    `- 导出日期：${requestedDate}`,
    `- 生成时间：${briefing.generatedAt}`,
    `- 数据源状态：${briefing.sourceStatus.label}`,
    "",
    "## 重点事件",
    briefing.topEvents.map(eventBlock).join("\n\n"),
    "",
    "## 后续研究问题",
    lineItems(briefing.followUpQuestions),
    "",
    "## 覆盖缺口",
    lineItems(briefing.coverageGaps),
    "",
    `> ${briefing.disclaimer}`,
  ].join("\n");
}

export function hypothesesToMarkdown(hypotheses: HypothesisView[]) {
  return [
    "# Global Alpha Radar 假设导出",
    "",
    `- 导出时间：${new Date().toISOString()}`,
    `- 假设数量：${hypotheses.length}`,
    "",
    hypotheses.map(hypothesisBlock).join("\n\n"),
    "",
    "> 本导出仅包含结构化摘要、用户笔记、来源链接和复盘记录，不包含 API Key、内部 prompt 或未授权全文。",
  ].join("\n");
}
