import { CalendarClock, ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Tag } from "@/components/ui/tag";
import {
  sourceBoundaryLabel,
  validationEvidenceTypeLabel,
  validationTaskStatusLabel,
  validationTaskStatusValues,
  type ValidationTaskStatus,
  type ValidationTaskView,
} from "@/lib/validation-task-types";

type ValidationTaskListProps = {
  selectedTaskId?: string;
  tasks: ValidationTaskView[];
};

function formatDate(value?: string | null) {
  if (!value) {
    return "未设置";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("zh-CN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function statusTone(status: ValidationTaskStatus) {
  if (status === "evidenceAdded") {
    return "confidence";
  }
  if (status === "unableToVerify") {
    return "evidence";
  }
  if (status === "closed") {
    return "muted";
  }
  return "source";
}

export function ValidationTaskList({
  selectedTaskId,
  tasks,
}: ValidationTaskListProps) {
  if (tasks.length === 0) {
    return (
      <EmptyState
        actionHref="/"
        actionLabel="生成机会卡片"
        icon={ClipboardList}
        title="暂无验证任务"
        description="在机会解读卡片里点击创建验证任务后，会进入这里排队跟踪。"
      />
    );
  }

  return (
    <section className="grid gap-4">
      {validationTaskStatusValues.map((status) => {
        const items = tasks.filter((task) => task.status === status);
        if (items.length === 0) {
          return null;
        }

        return (
          <section className="grid gap-3" key={status}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{validationTaskStatusLabel[status]}</h2>
              <span className="text-xs font-semibold text-[var(--gar-text-muted)]">{items.length} 条</span>
            </div>
            <div className="grid gap-3">
              {items.map((task) => (
                <a
                  className={[
                    "grid gap-3 rounded-[8px] border bg-[var(--gar-surface)] p-4 hover:border-[var(--gar-brand)]",
                    selectedTaskId === task.id ? "border-[var(--gar-brand)] shadow-sm" : "border-[var(--gar-border)]",
                  ].join(" ")}
                  href={`/validation-tasks?taskId=${encodeURIComponent(task.id)}`}
                  key={task.id}
                >
                  <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap gap-2">
                        <Tag tone={statusTone(task.status)}>{validationTaskStatusLabel[task.status]}</Tag>
                        <Tag tone="evidence">{validationEvidenceTypeLabel[task.evidenceType]}</Tag>
                        <Tag tone="source">{sourceBoundaryLabel[task.sourceBoundary]}</Tag>
                      </div>
                      <h3 className="text-[15px] font-semibold leading-6">{task.title}</h3>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[var(--gar-text-muted)]">
                      <CalendarClock aria-hidden="true" className="size-3" />
                      {formatDate(task.dueAt ?? task.reviewAt)}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                    {task.queryAction}
                  </p>
                  {task.resultSummary ? (
                    <p className="text-xs font-semibold text-[var(--gar-brand)]">{task.resultSummary}</p>
                  ) : null}
                </a>
              ))}
            </div>
          </section>
        );
      })}
    </section>
  );
}
