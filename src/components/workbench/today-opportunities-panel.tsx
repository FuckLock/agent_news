import { AlertTriangle, ArrowRight, CheckCircle2, CircleDot, Radar } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Tag } from "@/components/ui/tag";
import {
  opportunityTypeLabel,
  sensitiveSignalLabel,
  type OpportunityCandidateView,
  type TodayOpportunitySummary,
} from "@/lib/opportunity-types";

type TodayOpportunitiesPanelProps = {
  selectedCandidateId?: string;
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

function missingEvidenceLabel(candidate: OpportunityCandidateView) {
  if (candidate.evidenceGap.missingEvidence.length === 0) {
    return "证据完整度待复核";
  }

  return `缺 ${candidate.evidenceGap.missingEvidence.slice(0, 3).join(" / ")}`;
}

function OpportunityQueueItem({
  candidate,
  highlighted,
}: {
  candidate: OpportunityCandidateView;
  highlighted: boolean;
}) {
  return (
    <a
      className={[
        "block rounded-[8px] border bg-white p-4 transition hover:border-[var(--gar-brand)]",
        highlighted ? "border-[var(--gar-brand)] shadow-sm" : "border-[var(--gar-border)]",
      ].join(" ")}
      href={`/?candidateId=${encodeURIComponent(candidate.id)}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <h2 className="text-[15px] font-semibold leading-6 text-[var(--gar-text-primary)]">
            {candidate.title}
          </h2>
          <p className="text-xs leading-5 text-[var(--gar-text-secondary)]">
            来源 {candidate.sourceTrace.length} · 影响窗口 {candidate.impactObjects.slice(0, 2).join(" / ") || "待确认"} · {missingEvidenceLabel(candidate)}
          </p>
          <div className="flex flex-wrap gap-2">
            {candidate.sensitiveSignals.slice(0, 2).map((signal) => (
              <Tag key={signal} tone="riskMedium">
                {sensitiveSignalLabel[signal]}
              </Tag>
            ))}
            {candidate.opportunityTypes.slice(0, 2).map((type) => (
              <Tag key={type} tone="cycle">
                {opportunityTypeLabel[type]}
              </Tag>
            ))}
          </div>
        </div>
        <div className={["shrink-0 text-2xl font-bold", scoreTone(candidate.score.total)].join(" ")}>
          {candidate.score.total}
        </div>
      </div>
    </a>
  );
}

function StatCard({
  icon: Icon,
  label,
  tone = "text-[var(--gar-text-primary)]",
  value,
}: {
  icon: typeof Radar;
  label: string;
  tone?: string;
  value: number | string;
}) {
  return (
    <div className="rounded-[8px] border border-[var(--gar-border)] bg-white p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--gar-text-secondary)]">
        <Icon aria-hidden="true" className="size-4" />
        {label}
      </div>
      <p
        className={[
          "mt-2 font-bold",
          typeof value === "number" ? "text-2xl" : "text-[13px] leading-5",
          tone,
        ].join(" ")}
      >
        {value}
      </p>
    </div>
  );
}

export function TodayOpportunitiesPanel({
  selectedCandidateId,
  summary,
}: TodayOpportunitiesPanelProps) {
  const candidates = summary.candidates.slice(0, 6);
  const highlightedId = selectedCandidateId ?? candidates[0]?.id;

  return (
    <section className="flex min-w-0 flex-1 flex-col gap-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-9">今日机会</h1>
          <p className="mt-1 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
            从最新消息中筛出敏感信号，并拆成可验证的机会候选。
          </p>
        </div>
        <a
          className="inline-flex h-10 w-fit items-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-4 text-[13px] font-semibold text-white"
          href="/opportunities"
        >
          打开机会流
          <ArrowRight aria-hidden="true" className="size-4" />
        </a>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard icon={Radar} label="机会候选" value={summary.candidates.length} />
        <StatCard icon={AlertTriangle} label="高敏信号" tone="text-[var(--gar-warning)]" value={summary.highSensitivityCount} />
        <StatCard icon={CircleDot} label="待验证路径" tone="text-[var(--gar-brand)]" value={summary.pendingValidationCount} />
        <StatCard icon={CheckCircle2} label="来源健康" tone="text-[var(--gar-success)]" value={summary.sourceHealthLabel} />
      </div>

      <div className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold">机会队列</h2>
            <p className="mt-1 text-xs text-[var(--gar-text-secondary)]">
              评分用于研究排序，必须结合证据缺口和反证条件阅读。
            </p>
          </div>
          <span className="text-xs font-semibold text-[var(--gar-text-muted)]">
            {candidates.length} 条
          </span>
        </div>

        {candidates.length === 0 ? (
          <EmptyState
            actionHref="/scan-tasks"
            actionLabel="配置扫描任务"
            icon={Radar}
            title="暂无高可信机会"
            description="最新扫描没有同时满足敏感信号、价值路径和证据强度的候选。可调整扫描规则或补充一手来源。"
          />
        ) : (
          <div className="grid gap-3">
            {candidates.map((candidate) => (
              <OpportunityQueueItem
                candidate={candidate}
                highlighted={candidate.id === highlightedId}
                key={candidate.id}
              />
            ))}
          </div>
        )}
      </div>

      <p className="text-[11px] leading-5 text-[var(--gar-text-muted)]">
        {summary.disclaimer}
      </p>
    </section>
  );
}
