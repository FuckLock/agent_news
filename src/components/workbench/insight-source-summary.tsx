import { CycleTag, RiskTag, Tag } from "@/components/ui/tag";
import type { EventSummary } from "@/lib/event-types";
import type { InsightCardView } from "@/lib/insight-card-types";
import type { OpportunityCandidateView } from "@/lib/opportunity-types";

type InsightSourceSummaryProps = {
  card?: InsightCardView;
  selectedCandidate?: OpportunityCandidateView;
  selectedEvent?: EventSummary;
};

export function InsightSourceSummary({
  card,
  selectedCandidate,
  selectedEvent,
}: InsightSourceSummaryProps) {
  const title = selectedEvent?.title ??
    selectedCandidate?.title ??
    card?.sourceLinks[0]?.title ??
    "手动线索";
  const summary = selectedEvent?.summary ??
    selectedCandidate?.summary ??
    card?.summaryZh ??
    "线索已保存，可生成结构化机会解读卡片。";

  return (
    <section className="grid gap-3 rounded-[8px] bg-[var(--gar-surface-alt)] p-4">
      {selectedEvent || selectedCandidate ? (
        <div className="flex flex-wrap gap-2">
          <CycleTag cycle={(selectedEvent?.cycle ?? selectedCandidate?.cycle) || "now"} />
          <RiskTag risk={(selectedEvent?.riskLevel ?? selectedCandidate?.riskLevel) || "medium"} />
          <Tag tone="source">
            {selectedEvent?.priorityScore ?? selectedCandidate?.score.total} 优先级
          </Tag>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Tag tone="source">手动线索</Tag>
        </div>
      )}
      <h3 className="text-base font-semibold leading-6">{title}</h3>
      <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">{summary}</p>
    </section>
  );
}
