import { CalendarClock, Library } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { CycleTag, Tag } from "@/components/ui/tag";
import {
  hypothesisStatuses,
  hypothesisStatusLabel,
  type HypothesisStatus,
  type HypothesisView,
} from "@/lib/hypothesis-types";

type HypothesisListProps = {
  hypotheses: HypothesisView[];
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

function statusTone(status: HypothesisStatus) {
  if (status === "strengthened" || status === "realized") {
    return "confidence";
  }
  if (status === "weakened" || status === "invalidated") {
    return "evidence";
  }
  return "source";
}

export function HypothesisList({ hypotheses }: HypothesisListProps) {
  if (hypotheses.length === 0) {
    return (
      <EmptyState
        actionHref="/"
        actionLabel="从简报保存"
        icon={Library}
        title="假设库为空"
        description="先在右侧信息差卡片中保存一条假设，再回到这里按状态跟踪。"
      />
    );
  }

  return (
    <section className="grid gap-4">
      {hypothesisStatuses.map((status) => {
        const items = hypotheses.filter((item) => item.status === status);
        if (items.length === 0) {
          return null;
        }

        return (
          <section className="grid gap-3" key={status}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{hypothesisStatusLabel[status]}</h2>
              <span className="text-xs font-semibold text-[var(--gar-text-muted)]">
                {items.length} 条
              </span>
            </div>
            <div className="grid gap-3">
              {items.map((item) => (
                <a
                  className="grid gap-3 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4 hover:border-[var(--gar-brand)]"
                  href={`/hypotheses/${item.id}`}
                  key={item.id}
                >
                  <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap gap-2">
                        <Tag tone={statusTone(item.status)}>{hypothesisStatusLabel[item.status]}</Tag>
                        <CycleTag cycle={item.cycle} />
                        <Tag tone="confidence">
                          {item.confidence === "high" ? "高置信" : item.confidence === "medium" ? "中置信" : "低置信"}
                        </Tag>
                      </div>
                      <h3 className="text-[15px] font-semibold leading-6">{item.thesis}</h3>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[var(--gar-text-muted)]">
                      <CalendarClock aria-hidden="true" className="size-3" />
                      {formatDate(item.reviewAt)}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                    {item.summaryZh ?? "该假设暂无原始摘要。"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.relatedAssets.slice(0, 4).map((asset) => (
                      <Tag key={asset}>{asset}</Tag>
                    ))}
                    {item.triggers.slice(0, 3).map((trigger) => (
                      <Tag key={trigger} tone="evidence">{trigger}</Tag>
                    ))}
                  </div>
                </a>
              ))}
            </div>
          </section>
        );
      })}
    </section>
  );
}
