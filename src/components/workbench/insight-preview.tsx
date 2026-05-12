import { AlertTriangle, FileText, Route, Sparkles } from "lucide-react";
import { Tag } from "@/components/ui/tag";
import {
  opportunityTypeLabel,
  sensitiveSignalLabel,
  type OpportunityCandidateView,
} from "@/lib/opportunity-types";

type InsightPreviewProps = {
  candidate?: OpportunityCandidateView;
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

function evidenceText(candidate: OpportunityCandidateView) {
  const missing = candidate.evidenceGap.missingEvidence;
  if (missing.length === 0) {
    return "当前没有明确证据缺口，仍需人工复核反证条件。";
  }

  return `证据缺口：${missing.slice(0, 4).join("、")}`;
}

export function InsightPreview({ candidate }: InsightPreviewProps) {
  if (!candidate) {
    return (
      <aside className="w-full shrink-0 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5 lg:w-[388px]">
        <div className="flex min-h-96 flex-col items-center justify-center gap-3 text-center">
          <Sparkles aria-hidden="true" className="size-6 text-[var(--gar-brand)]" />
          <h2 className="text-base font-semibold">等待机会候选</h2>
          <p className="max-w-72 text-xs leading-5 text-[var(--gar-text-secondary)]">
            重新扫描或添加手动线索后，系统会在这里预览机会解读。
          </p>
        </div>
      </aside>
    );
  }

  const fullCardHref = candidate.eventClusterId
    ? `/?candidateId=${encodeURIComponent(candidate.id)}&showCard=1`
    : "/opportunities";

  return (
    <aside className="w-full shrink-0 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5 lg:w-[388px]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[var(--gar-brand)]">机会解读卡片</p>
          <h2 className="mt-2 text-xl font-semibold leading-7">{candidate.title}</h2>
        </div>
        <div className={["text-3xl font-bold", scoreTone(candidate.score.total)].join(" ")}>
          {candidate.score.total}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {candidate.sensitiveSignals.slice(0, 3).map((signal) => (
          <Tag key={signal} tone="riskMedium">
            {sensitiveSignalLabel[signal]}
          </Tag>
        ))}
        {candidate.opportunityTypes.slice(0, 3).map((type) => (
          <Tag key={type} tone="cycle">
            {opportunityTypeLabel[type]}
          </Tag>
        ))}
      </div>

      <section className="mt-4 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface-alt)] p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
          <Route aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
          价值转化路径
        </div>
        <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
          {candidate.valuePath.transmission}
        </p>
        <ol className="mt-3 grid gap-2 text-[12px] leading-5 text-[var(--gar-text-primary)]">
          {candidate.valuePath.possibleOutcomes.slice(0, 3).map((outcome, index) => (
            <li key={outcome}>
              {index + 1}. {outcome}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-4 rounded-[8px] border border-[var(--gar-danger)] bg-[var(--gar-danger-soft)] p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--gar-danger)]">
          <AlertTriangle aria-hidden="true" className="size-4" />
          {evidenceText(candidate)}
        </div>
        <p className="text-[12px] leading-5 text-[var(--gar-text-secondary)]">
          {candidate.counterEvidence[0]?.condition ?? "需要补充能推翻当前判断的反向证据。"}
        </p>
      </section>

      <section className="mt-4 rounded-[8px] border border-[var(--gar-border)] p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
          <FileText aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
          下一步验证
        </div>
        <ul className="grid gap-2 text-[12px] leading-5 text-[var(--gar-text-secondary)]">
          {candidate.nextValidationActions.slice(0, 3).map((action) => (
            <li key={`${action.evidenceType}-${action.queryAction}`}>
              {action.queryAction}
            </li>
          ))}
        </ul>
      </section>

      <a
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-4 text-[13px] font-semibold text-white"
        href={fullCardHref}
      >
        <Sparkles aria-hidden="true" className="size-4" />
        生成完整解读
      </a>
    </aside>
  );
}
