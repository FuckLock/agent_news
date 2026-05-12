import { CheckCircle2, FileSearch, Route, ShieldAlert } from "lucide-react";
import { Tag } from "@/components/ui/tag";
import {
  opportunityTypeLabel,
  sensitiveSignalLabel,
} from "@/lib/opportunity-types";
import type { InsightCardView } from "@/lib/insight-card-types";

type InsightCardDetailsProps = {
  card: InsightCardView;
  createdDrafts: Set<number>;
  creatingDraftIndex?: number;
  onCreateValidationTask: (draftIndex: number) => void;
};

function scoreRows(card: InsightCardView) {
  const score = card.scoreBreakdown;
  if (!score) {
    return [];
  }

  return [
    ["敏感度", `${score.sensitivity} / 30`],
    ["价值路径", `${score.valuePath} / 30`],
    ["证据强度", `${score.evidenceStrength} / 25`],
    ["时效匹配", `${score.attentionTiming} / 25`],
    ["反证风险", `${score.counterEvidenceRisk}`],
  ];
}

export function InsightCardDetails({
  card,
  createdDrafts,
  creatingDraftIndex,
  onCreateValidationTask,
}: InsightCardDetailsProps) {
  return (
    <>
      <section className="grid gap-3 border-t border-[var(--gar-border)] pt-4">
        <div className="flex flex-wrap gap-2">
          {card.sensitiveSignals.map((signal) => (
            <Tag key={signal} tone="riskMedium">{sensitiveSignalLabel[signal]}</Tag>
          ))}
          {card.opportunityTypes.map((type) => (
            <Tag key={type} tone="cycle">{opportunityTypeLabel[type]}</Tag>
          ))}
        </div>
        {card.scoreBreakdown ? (
          <div className="rounded-[8px] border border-[var(--gar-border)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold">评分拆解</h3>
              <span className="text-lg font-bold text-[var(--gar-success)]">
                {card.scoreBreakdown.total} / 100
              </span>
            </div>
            <dl className="grid gap-1 text-xs leading-5 text-[var(--gar-text-secondary)]">
              {scoreRows(card).map(([label, value]) => (
                <div className="flex justify-between gap-4" key={label}>
                  <dt>{label}</dt>
                  <dd className="font-semibold text-[var(--gar-text-primary)]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </section>

      {card.valuePath ? (
        <section className="grid gap-3 border-t border-[var(--gar-border)] pt-4">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Route aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
            价值转化路径
          </div>
          <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
            {card.valuePath.transmission}
          </p>
          <div className="grid gap-2">
            {card.valuePath.possibleOutcomes.slice(0, 3).map((outcome, index) => (
              <div className="rounded-[6px] bg-[var(--gar-surface-alt)] p-3 text-xs font-semibold leading-5" key={outcome}>
                {String(index + 1).padStart(2, "0")} · {outcome}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-3 border-t border-[var(--gar-border)] pt-4">
        <h3 className="text-xs font-semibold">证据矩阵</h3>
        <div className="grid gap-2">
          {card.evidenceMatrix.map((item) => (
            <div
              className={[
                "rounded-[6px] border p-3 text-xs leading-5",
                item.status === "present"
                  ? "border-[var(--gar-success)] bg-[var(--gar-success-soft)]"
                  : "border-[var(--gar-danger)] bg-[var(--gar-danger-soft)]",
              ].join(" ")}
              key={`${item.evidenceType}-${item.status}`}
            >
              <p className="font-semibold">{item.evidenceType} · {item.status}</p>
              <p className="text-[var(--gar-text-secondary)]">{item.note} · 来源 {item.sourceCount}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 border-t border-[var(--gar-border)] pt-4">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <ShieldAlert aria-hidden="true" className="size-4 text-[var(--gar-danger)]" />
          反证条件
        </div>
        {card.counterEvidence.map((item) => (
          <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]" key={item.condition}>
            {item.condition} · 需补：{item.evidenceNeeded}
          </p>
        ))}
      </section>

      <section className="rounded-[8px] bg-[var(--gar-text-primary)] p-4 text-white">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <FileSearch aria-hidden="true" className="size-4" />
          下一步验证
        </div>
        <div className="grid gap-3">
          {card.validationTaskDrafts.length > 0 ? card.validationTaskDrafts.map((draft, index) => (
            <div className="rounded-[6px] bg-white/10 p-3" key={`${draft.title}-${index}`}>
              <p className="text-[13px] font-semibold">{draft.title}</p>
              <p className="mt-1 text-xs leading-5 text-white/75">{draft.queryAction}</p>
              <button
                className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[6px] bg-white px-3 text-xs font-semibold text-[var(--gar-text-primary)] disabled:opacity-60"
                disabled={createdDrafts.has(index) || creatingDraftIndex === index}
                onClick={() => onCreateValidationTask(index)}
                type="button"
              >
                <CheckCircle2 aria-hidden="true" className="size-4" />
                {createdDrafts.has(index) ? "已创建验证任务" : creatingDraftIndex === index ? "创建中" : "创建验证任务"}
              </button>
            </div>
          )) : (
            <p className="text-xs leading-5 text-white/75">当前卡片没有可创建的验证任务草案。</p>
          )}
        </div>
      </section>

      {card.sourceTrace.length > 0 ? (
        <section className="grid gap-2 border-t border-[var(--gar-border)] pt-4">
          <h3 className="text-xs font-semibold">来源轨迹</h3>
          {card.sourceTrace.slice(0, 5).map((source) => (
            <p className="truncate text-xs leading-5 text-[var(--gar-text-secondary)]" key={`${source.rawItemId}-${source.title}`}>
              {source.sourceType} · {source.title}
            </p>
          ))}
        </section>
      ) : null}
    </>
  );
}
