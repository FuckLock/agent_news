import { ExternalLink, History, ListChecks } from "lucide-react";
import { EvidenceTimeline } from "@/components/hypotheses/evidence-timeline";
import { HypothesisLearningActions } from "@/components/learning/hypothesis-learning-actions";
import { ReviewEditor } from "@/components/hypotheses/review-editor";
import { StatusControl } from "@/components/hypotheses/status-control";
import { CycleTag, Tag } from "@/components/ui/tag";
import {
  sourceBoundaryLabel,
  validationEvidenceTypeLabel,
  validationTaskStatusLabel,
  type ValidationTaskView,
} from "@/lib/validation-task-types";
import {
  type EvidenceTimelineItem,
  hypothesisStatusLabel,
  type HypothesisStatus,
  type HypothesisView,
} from "@/lib/hypothesis-types";

type HypothesisDetailProps = {
  evidenceTimeline: EvidenceTimelineItem[];
  hypothesis: HypothesisView;
  validationTasks: ValidationTaskView[];
};

function formatDate(value?: string | null) {
  if (!value) {
    return "未设置";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("zh-CN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function statusLabel(status?: HypothesisStatus | null) {
  return status ? hypothesisStatusLabel[status] : "初始";
}

export function HypothesisDetail({
  evidenceTimeline,
  hypothesis,
  validationTasks,
}: HypothesisDetailProps) {
  const card = hypothesis.card;

  return (
    <section className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap gap-2">
              <Tag tone="source">{hypothesisStatusLabel[hypothesis.status]}</Tag>
              <CycleTag cycle={hypothesis.cycle} />
              <Tag tone="confidence">
                {hypothesis.confidence === "high" ? "高置信" : hypothesis.confidence === "medium" ? "中置信" : "低置信"}
              </Tag>
              <Tag>复盘 {formatDate(hypothesis.reviewAt)}</Tag>
            </div>
            <h1 className="text-xl font-semibold leading-8">{hypothesis.thesis}</h1>
            <p className="mt-2 max-w-3xl text-[13px] leading-5 text-[var(--gar-text-secondary)]">
              {hypothesis.summaryZh ?? "该假设暂无原始摘要。"}
            </p>
          </div>
          <StatusControl hypothesisId={hypothesis.id} status={hypothesis.status} />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-4">
          <section className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
            <div className="mb-3 flex items-center gap-2">
              <ListChecks aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
              <h2 className="text-[15px] font-semibold">验证指标</h2>
            </div>
            <div className="grid gap-2">
              {hypothesis.metrics.map((metric) => (
                <div className="rounded-[6px] bg-[var(--gar-surface-alt)] p-3" key={metric.id}>
                  <p className="text-[13px] font-semibold">{metric.label}</p>
                  <p className="mt-1 text-xs text-[var(--gar-text-secondary)]">
                    类型：{metric.metricType}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
            <h2 className="text-[15px] font-semibold">原始 AI 解读</h2>
            <div className="mt-3 grid gap-4 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
              {card?.facts.map((fact) => <p key={fact.claim}>事实：{fact.claim}</p>)}
              {card?.inferences.map((item) => (
                <p key={item.statement}>推断：{item.statement} · {item.reasoning}</p>
              ))}
              {hypothesis.risks.map((risk) => <p key={risk}>风险：{risk}</p>)}
            </div>
            {card?.sourceLinks.length ? (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--gar-border)] pt-3">
                {card.sourceLinks.map((source) => (
                  <a
                    className="inline-flex max-w-full items-center gap-1 truncate text-xs font-semibold text-[var(--gar-brand)]"
                    href={source.url ?? "#"}
                    key={source.rawItemId}
                    rel="noreferrer"
                    target={source.url ? "_blank" : undefined}
                  >
                    <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
                    <span className="truncate">{source.title}</span>
                  </a>
                ))}
              </div>
            ) : null}
          </section>
          <EvidenceTimeline items={evidenceTimeline} />
        </div>

        <div className="grid content-start gap-4">
          <section className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
            <div className="mb-3 flex items-center gap-2">
              <ListChecks aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
              <h2 className="text-[15px] font-semibold">关联验证任务</h2>
            </div>
            {validationTasks.length === 0 ? (
              <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                暂无关联验证任务，可从机会解读卡片的下一步验证中创建。
              </p>
            ) : (
              <div className="grid gap-3">
                {validationTasks.map((task) => (
                  <a
                    className="grid gap-2 rounded-[6px] bg-[var(--gar-surface-alt)] p-3 hover:bg-[var(--gar-neutral-soft)]"
                    href={`/validation-tasks?taskId=${task.id}`}
                    key={task.id}
                  >
                    <div className="flex flex-wrap gap-2">
                      <Tag tone="source">{validationTaskStatusLabel[task.status]}</Tag>
                      <Tag tone="evidence">{validationEvidenceTypeLabel[task.evidenceType]}</Tag>
                      <Tag>{sourceBoundaryLabel[task.sourceBoundary]}</Tag>
                    </div>
                    <p className="text-[13px] font-semibold leading-5">{task.title}</p>
                    {task.resultSummary ? (
                      <p className="text-xs leading-5 text-[var(--gar-text-secondary)]">{task.resultSummary}</p>
                    ) : null}
                  </a>
                ))}
              </div>
            )}
          </section>
          <HypothesisLearningActions hypothesis={hypothesis} />
          <ReviewEditor hypothesisId={hypothesis.id} status={hypothesis.status} />
          <section className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
            <div className="mb-3 flex items-center gap-2">
              <History aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
              <h2 className="text-[15px] font-semibold">复盘时间线</h2>
            </div>
            <div className="grid gap-3">
              {hypothesis.reviews.map((review) => (
                <article className="rounded-[6px] bg-[var(--gar-surface-alt)] p-3" key={review.id}>
                  <p className="text-xs font-semibold text-[var(--gar-text-muted)]">
                    {statusLabel(review.previousStatus)} → {statusLabel(review.nextStatus)}
                  </p>
                  <p className="mt-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                    {review.note ?? "未填写复盘说明。"}
                  </p>
                  <p className="mt-2 text-[11px] text-[var(--gar-text-muted)]">
                    {formatDate(review.createdAt)}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
