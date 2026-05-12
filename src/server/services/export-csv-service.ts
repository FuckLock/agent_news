import { assetClassLabel, cycleLabel, riskLabel, type EventSummary, type TodayBriefing } from "@/lib/event-types";
import { hypothesisStatusLabel, type HypothesisView } from "@/lib/hypothesis-types";
import type { TodayOpportunitySummary } from "@/lib/opportunity-types";
import {
  validationEvidenceTypeLabel,
  validationTaskStatusLabel,
  type ValidationTaskView,
} from "@/lib/validation-task-types";

function cell(value: unknown) {
  const text = String(value ?? "").replace(/\r?\n/g, " ").trim();
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function table(headers: string[], rows: unknown[][]) {
  return [headers, ...rows].map((row) => row.map(cell).join(",")).join("\n");
}

export function briefingToCsv(
  briefing: TodayBriefing,
  opportunities?: TodayOpportunitySummary,
  validationTasks: ValidationTaskView[] = [],
) {
  const eventRows = briefing.topEvents.map((event: EventSummary) => [
    "event",
    event.title,
    event.summary ?? "",
    cycleLabel[event.cycle],
    riskLabel[event.riskLevel],
    event.priorityScore,
    event.userMatchScore,
    event.assetClasses.map((assetClass) => assetClassLabel[assetClass]).join(" / "),
    event.coverageGap.missingEvidence.join(" / "),
    event.sources.map((source) => source.url ?? source.title).join(" | "),
    "",
    "",
    "",
  ]);
  const candidateRows = (opportunities?.candidates ?? []).map((candidate) => [
    "opportunity",
    candidate.title,
    candidate.summary ?? "",
    cycleLabel[candidate.cycle],
    riskLabel[candidate.riskLevel],
    candidate.score.total,
    "",
    candidate.impactObjects.join(" / "),
    candidate.evidenceGap.missingEvidence.join(" / "),
    candidate.sourceTrace.map((source) => source.url ?? source.title).join(" | "),
    `${candidate.score.sensitivity}/${candidate.score.valuePath}/${candidate.score.evidenceStrength}/${candidate.score.attentionTiming}/${candidate.score.counterEvidenceRisk}`,
    candidate.nextValidationActions.map((action) => action.queryAction).join(" | "),
    "",
  ]);
  const taskRows = validationTasks.map((task) => [
    "validation_task",
    task.title,
    task.queryAction,
    "",
    "",
    task.priority,
    "",
    validationEvidenceTypeLabel[task.evidenceType],
    task.targetSources.join(" / "),
    task.resultEvidence.join(" | "),
    "",
    task.completionCriteria,
    validationTaskStatusLabel[task.status],
  ]);

  return table([
    "记录类型",
    "标题",
    "摘要",
    "周期",
    "风险",
    "优先级",
    "关注匹配",
    "资产类别",
    "缺失证据",
    "来源链接",
    "候选评分拆解",
    "验证动作",
    "验证任务状态",
  ], [...eventRows, ...candidateRows, ...taskRows]);
}

export function hypothesesToCsv(
  hypotheses: HypothesisView[],
  validationTasks: ValidationTaskView[] = [],
) {
  const rows = hypotheses.map((hypothesis) => [
    hypothesis.thesis,
    hypothesisStatusLabel[hypothesis.status],
    cycleLabel[hypothesis.cycle],
    hypothesis.confidence,
    hypothesis.reviewAt ?? "",
    hypothesis.relatedAssets.join(" / "),
    hypothesis.triggers.join(" / "),
    hypothesis.risks.join(" / "),
    hypothesis.reviews.length,
    validationTasks
      .filter((task) => task.hypothesisId === hypothesis.id)
      .map((task) => `${task.title}:${validationTaskStatusLabel[task.status]}`)
      .join(" | "),
    hypothesis.card?.sourceLinks.map((source) => source.url ?? source.title).join(" | ") ?? "",
  ]);

  return table([
    "假设",
    "状态",
    "周期",
    "置信度",
    "复盘日期",
    "相关资产",
    "验证指标",
    "风险",
    "复盘记录数",
    "验证任务状态",
    "来源链接",
  ], rows);
}
