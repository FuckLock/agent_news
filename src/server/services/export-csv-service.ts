import { assetClassLabel, cycleLabel, riskLabel, type EventSummary, type TodayBriefing } from "@/lib/event-types";
import { hypothesisStatusLabel, type HypothesisView } from "@/lib/hypothesis-types";

function cell(value: unknown) {
  const text = String(value ?? "").replace(/\r?\n/g, " ").trim();
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function table(headers: string[], rows: unknown[][]) {
  return [headers, ...rows].map((row) => row.map(cell).join(",")).join("\n");
}

export function briefingToCsv(briefing: TodayBriefing) {
  const rows = briefing.topEvents.map((event: EventSummary) => [
    event.title,
    event.summary ?? "",
    cycleLabel[event.cycle],
    riskLabel[event.riskLevel],
    event.priorityScore,
    event.userMatchScore,
    event.assetClasses.map((assetClass) => assetClassLabel[assetClass]).join(" / "),
    event.coverageGap.missingEvidence.join(" / "),
    event.sources.map((source) => source.url ?? source.title).join(" | "),
  ]);

  return table([
    "标题",
    "摘要",
    "周期",
    "风险",
    "优先级",
    "关注匹配",
    "资产类别",
    "缺失证据",
    "来源链接",
  ], rows);
}

export function hypothesesToCsv(hypotheses: HypothesisView[]) {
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
    "来源链接",
  ], rows);
}
