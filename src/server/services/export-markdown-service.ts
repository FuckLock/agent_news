import { assetClassLabel, cycleLabel, riskLabel, type EventSummary, type TodayBriefing } from "@/lib/event-types";
import { hypothesisStatusLabel, type HypothesisView } from "@/lib/hypothesis-types";
import {
  opportunityTypeLabel,
  sensitiveSignalLabel,
  type TodayOpportunitySummary,
} from "@/lib/opportunity-types";
import {
  validationEvidenceTypeLabel,
  validationTaskStatusLabel,
  type ValidationTaskView,
} from "@/lib/validation-task-types";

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

function opportunityBlock(opportunities?: TodayOpportunitySummary) {
  if (!opportunities || opportunities.candidates.length === 0) {
    return "- 无";
  }

  return opportunities.candidates.slice(0, 20).map((candidate) => [
    `### ${candidate.title}`,
    "",
    `- 总分：${candidate.score.total}`,
    `- 评分拆解：敏感度 ${candidate.score.sensitivity} / 价值路径 ${candidate.score.valuePath} / 证据强度 ${candidate.score.evidenceStrength} / 时效 ${candidate.score.attentionTiming} / 反证风险 ${candidate.score.counterEvidenceRisk}`,
    `- 敏感信号：${candidate.sensitiveSignals.map((item) => sensitiveSignalLabel[item]).join("、") || "无"}`,
    `- 机会类型：${candidate.opportunityTypes.map((item) => opportunityTypeLabel[item]).join("、") || "无"}`,
    `- 证据缺口：${candidate.evidenceGap.missingEvidence.join("、") || "无"}`,
    `- 价值路径：${candidate.valuePath.transmission}`,
  ].join("\n")).join("\n\n");
}

function validationTaskLines(tasks: ValidationTaskView[]) {
  return tasks.length > 0 ? tasks.map((task) =>
    `- ${task.title}｜${validationTaskStatusLabel[task.status]}｜${validationEvidenceTypeLabel[task.evidenceType]}｜${task.resultSummary ?? task.queryAction}`,
  ).join("\n") : "- 无";
}

export function briefingToMarkdown(
  briefing: TodayBriefing,
  requestedDate: string,
  opportunities?: TodayOpportunitySummary,
  validationTasks: ValidationTaskView[] = [],
) {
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
    "## 机会候选",
    opportunityBlock(opportunities),
    "",
    "## 验证任务",
    validationTaskLines(validationTasks),
    "",
    `> ${briefing.disclaimer}`,
  ].join("\n");
}

export function hypothesesToMarkdown(
  hypotheses: HypothesisView[],
  validationTasks: ValidationTaskView[] = [],
) {
  return [
    "# Global Alpha Radar 假设导出",
    "",
    `- 导出时间：${new Date().toISOString()}`,
    `- 假设数量：${hypotheses.length}`,
    "",
    hypotheses.map(hypothesisBlock).join("\n\n"),
    "",
    "## 关联验证任务",
    validationTaskLines(validationTasks),
    "",
    "> 本导出仅包含结构化摘要、用户笔记、来源链接和复盘记录，不包含 API Key、内部 prompt 或未授权全文。",
  ].join("\n");
}
