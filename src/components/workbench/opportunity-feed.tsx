import { Download, Filter } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Tag } from "@/components/ui/tag";
import {
  opportunityTypeLabel,
  sensitiveSignalLabel,
  type OpportunityCandidateView,
  type TodayOpportunitySummary,
} from "@/lib/opportunity-types";

export type OpportunityFeedFilters = {
  gapOnly?: boolean;
  minScore?: number;
  q?: string;
};

type OpportunityFeedProps = {
  candidates: OpportunityCandidateView[];
  filters: OpportunityFeedFilters;
  summary: TodayOpportunitySummary;
};

function scoreTone(score: number) {
  if (score >= 70) {
    return "text-[var(--gar-success)]";
  }
  if (score >= 55) {
    return "text-[var(--gar-brand)]";
  }
  return "text-[var(--gar-warning)]";
}

function filterHref(next: OpportunityFeedFilters) {
  const params = new URLSearchParams();
  const q = next.q?.trim();
  if (q) {
    params.set("q", q);
  }
  if (next.minScore) {
    params.set("priority", String(next.minScore));
  }
  if (next.gapOnly) {
    params.set("gap", "1");
  }

  const query = params.toString();
  return query ? `/opportunities?${query}` : "/opportunities";
}

function evidenceSummary(candidate: OpportunityCandidateView) {
  const missing = candidate.evidenceGap.missingEvidence;
  if (missing.length === 0) {
    return "无明确缺口，仍需复核反证";
  }

  return `缺 ${missing.slice(0, 3).join(" / ")}`;
}

function OpportunityRow({ candidate }: { candidate: OpportunityCandidateView }) {
  return (
    <tr className="border-t border-[var(--gar-border)] align-top">
      <td className="min-w-[320px] px-4 py-5">
        <a
          className="font-semibold leading-6 text-[var(--gar-text-primary)] hover:text-[var(--gar-brand)]"
          href={`/?candidateId=${encodeURIComponent(candidate.id)}`}
        >
          {candidate.title}
        </a>
        <p className="mt-2 text-xs leading-5 text-[var(--gar-text-secondary)]">
          来源 {candidate.sourceTrace.length} · 影响窗口 {candidate.impactObjects.slice(0, 2).join(" / ") || "待确认"}
        </p>
      </td>
      <td className="px-4 py-5">
        <div className="flex max-w-[220px] flex-wrap gap-2">
          {candidate.sensitiveSignals.slice(0, 2).map((signal) => (
            <Tag key={signal} tone="riskMedium">
              {sensitiveSignalLabel[signal]}
            </Tag>
          ))}
        </div>
      </td>
      <td className="px-4 py-5">
        <div className="flex max-w-[220px] flex-wrap gap-2">
          {candidate.opportunityTypes.slice(0, 2).map((type) => (
            <Tag key={type} tone="cycle">
              {opportunityTypeLabel[type]}
            </Tag>
          ))}
        </div>
      </td>
      <td className="px-4 py-5">
        <span className={["text-xl font-bold", scoreTone(candidate.score.total)].join(" ")}>
          {candidate.score.total}
        </span>
      </td>
      <td className="min-w-[260px] px-4 py-5">
        <p className="text-[13px] font-semibold leading-5">{evidenceSummary(candidate)}</p>
        <p className="mt-1 text-xs leading-5 text-[var(--gar-text-secondary)]">
          {candidate.nextValidationActions[0]?.queryAction ?? "等待人工复核下一步验证动作。"}
        </p>
      </td>
    </tr>
  );
}

export function OpportunityFeed({
  candidates,
  filters,
  summary,
}: OpportunityFeedProps) {
  const highSignalCount = candidates.filter((candidate) => candidate.score.sensitivity >= 24).length;
  const gapCount = candidates.filter((candidate) =>
    candidate.evidenceGap.missingEvidence.length > 0 || candidate.evidenceGap.counterEvidenceMissing,
  ).length;

  return (
    <section className="flex min-w-0 flex-1 flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-9">机会流</h1>
          <p className="mt-1 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
            按敏感信号、机会类型、影响窗口和证据强度筛选所有候选。
          </p>
        </div>
        <a
          className="inline-flex h-10 w-fit items-center gap-2 rounded-[6px] bg-[var(--gar-text-primary)] px-4 text-[13px] font-semibold text-white"
          download="opportunity-candidates.json"
          href="/api/opportunities?limit=200"
        >
          <Download aria-hidden="true" className="size-4" />
          导出候选
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          className={[
            "inline-flex h-9 items-center gap-2 rounded-[6px] border px-3 text-[13px] font-semibold",
            filters.minScore === 70
              ? "border-[var(--gar-text-primary)] bg-[var(--gar-text-primary)] text-white"
              : "border-[var(--gar-border)] bg-white text-[var(--gar-text-primary)]",
          ].join(" ")}
          href={filterHref({ ...filters, minScore: filters.minScore === 70 ? undefined : 70 })}
        >
          <Filter aria-hidden="true" className="size-4" />
          优先级 &gt; 70
        </a>
        <a
          className={[
            "inline-flex h-9 items-center rounded-[6px] border px-3 text-[13px] font-semibold",
            filters.gapOnly
              ? "border-[var(--gar-text-primary)] bg-[var(--gar-text-primary)] text-white"
              : "border-[var(--gar-border)] bg-white text-[var(--gar-text-primary)]",
          ].join(" ")}
          href={filterHref({ ...filters, gapOnly: !filters.gapOnly })}
        >
          仅看证据缺口
        </a>
        {(filters.gapOnly || filters.minScore || filters.q) ? (
          <a
            className="inline-flex h-9 items-center rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold"
            href="/opportunities"
          >
            清除筛选
          </a>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-[8px] border border-[var(--gar-border)] bg-white">
        {candidates.length === 0 ? (
          <div className="p-6">
            <EmptyState
              actionHref="/opportunities"
              actionLabel="查看全部候选"
              icon={Filter}
              title="没有匹配的机会候选"
              description="放宽优先级、证据缺口或搜索条件后再查看。"
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left">
              <thead className="bg-[var(--gar-surface-alt)] text-xs font-semibold text-[var(--gar-text-secondary)]">
                <tr>
                  <th className="px-4 py-3">机会候选</th>
                  <th className="px-4 py-3">敏感信号</th>
                  <th className="px-4 py-3">机会类型</th>
                  <th className="px-4 py-3">评分</th>
                  <th className="px-4 py-3">证据 / 缺口</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((candidate) => (
                  <OpportunityRow candidate={candidate} key={candidate.id} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-[8px] border border-[var(--gar-border)] bg-white p-4 text-xs font-semibold leading-5 text-[var(--gar-text-secondary)]">
        显示 {candidates.length} 个候选 · {gapCount} 个证据缺口 · {highSignalCount} 个高敏信号 · 总候选 {summary.candidates.length}
      </div>
    </section>
  );
}
