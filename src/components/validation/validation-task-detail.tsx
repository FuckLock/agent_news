"use client";

import { CheckCircle2, LinkIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  hypothesisStatuses,
  hypothesisStatusLabel,
  type HypothesisStatus,
} from "@/lib/hypothesis-types";
import {
  sourceBoundaryLabel,
  validationEvidenceTypeLabel,
  validationTaskStatusLabel,
  validationTaskStatusValues,
  type ValidationTaskStatus,
  type ValidationTaskView,
} from "@/lib/validation-task-types";
import { Tag } from "@/components/ui/tag";

type ValidationTaskDetailProps = {
  task?: ValidationTaskView;
};

function splitEvidence(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ValidationTaskDetail({ task }: ValidationTaskDetailProps) {
  const router = useRouter();
  const [message, setMessage] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<ValidationTaskStatus>(task?.status ?? "pending");
  const [resultSummary, setResultSummary] = useState(task?.resultSummary ?? "");
  const [resultEvidenceText, setResultEvidenceText] = useState((task?.resultEvidence ?? []).join("\n"));
  const [hypothesisStatus, setHypothesisStatus] = useState<HypothesisStatus | "">("");

  if (!task) {
    return (
      <aside className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5">
        <div className="flex min-h-80 flex-col items-center justify-center gap-3 text-center">
          <CheckCircle2 aria-hidden="true" className="size-6 text-[var(--gar-brand)]" />
          <h2 className="text-base font-semibold">选择验证任务</h2>
          <p className="max-w-72 text-xs leading-5 text-[var(--gar-text-secondary)]">
            从左侧队列选择任务后，可补充结果并同步更新假设状态。
          </p>
        </div>
      </aside>
    );
  }

  const save = async () => {
    setLoading(true);
    setMessage(undefined);

    try {
      const response = await fetch("/api/validation-tasks", {
        body: JSON.stringify({
          hypothesisReviewNote: resultSummary,
          hypothesisStatus: hypothesisStatus || undefined,
          id: task.id,
          resultEvidence: splitEvidence(resultEvidenceText),
          resultSummary: resultSummary.trim() || null,
          status,
        }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "验证任务保存失败。");
      }

      setMessage("验证任务已更新。");
      router.refresh();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "验证任务保存失败。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5">
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-xs font-semibold text-[var(--gar-brand)]">验证任务详情</p>
          <h2 className="mt-1 text-xl font-semibold leading-7">{task.title}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Tag tone="source">{validationTaskStatusLabel[task.status]}</Tag>
          <Tag tone="evidence">{validationEvidenceTypeLabel[task.evidenceType]}</Tag>
          <Tag tone="cycle">{sourceBoundaryLabel[task.sourceBoundary]}</Tag>
        </div>
        <section className="rounded-[8px] bg-[var(--gar-surface-alt)] p-4 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
          <p className="font-semibold text-[var(--gar-text-primary)]">{task.queryAction}</p>
          <p className="mt-2">完成标准：{task.completionCriteria}</p>
          {task.hypothesisId ? (
            <a
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--gar-brand)]"
              href={`/hypotheses/${task.hypothesisId}`}
            >
              <LinkIcon aria-hidden="true" className="size-3" />
              打开关联假设
            </a>
          ) : null}
        </section>
        <label className="grid gap-2 text-xs font-semibold">
          任务状态
          <select
            className="h-10 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--gar-brand)]"
            onChange={(event) => setStatus(event.target.value as ValidationTaskStatus)}
            value={status}
          >
            {validationTaskStatusValues.filter((item) => item !== "draft").map((item) => (
              <option key={item} value={item}>{validationTaskStatusLabel[item]}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-xs font-semibold">
          结果摘要
          <textarea
            className="min-h-[96px] rounded-[6px] border border-[var(--gar-border)] px-3 py-2 text-[13px] leading-5 outline-none focus:border-[var(--gar-brand)]"
            onChange={(event) => setResultSummary(event.target.value)}
            placeholder="记录新证据如何增强、削弱或无法验证原假设"
            value={resultSummary}
          />
        </label>
        <label className="grid gap-2 text-xs font-semibold">
          证据链接或说明
          <textarea
            className="min-h-[96px] rounded-[6px] border border-[var(--gar-border)] px-3 py-2 text-[13px] leading-5 outline-none focus:border-[var(--gar-brand)]"
            onChange={(event) => setResultEvidenceText(event.target.value)}
            placeholder="每行一条 URL、来源标题或人工说明"
            value={resultEvidenceText}
          />
        </label>
        {task.hypothesisId ? (
          <label className="grid gap-2 text-xs font-semibold">
            同步更新假设状态
            <select
              className="h-10 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--gar-brand)]"
              onChange={(event) => setHypothesisStatus(event.target.value as HypothesisStatus | "")}
              value={hypothesisStatus}
            >
              <option value="">不更新假设</option>
              {hypothesisStatuses.map((item) => (
                <option key={item} value={item}>{hypothesisStatusLabel[item]}</option>
              ))}
            </select>
          </label>
        ) : null}
        <button
          className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-4 text-[13px] font-semibold text-white disabled:opacity-60"
          disabled={loading}
          onClick={save}
          type="button"
        >
          <CheckCircle2 aria-hidden="true" className="size-4" />
          {loading ? "保存中" : "保存任务结果"}
        </button>
        {message ? <p className="text-xs font-semibold text-[var(--gar-text-secondary)]">{message}</p> : null}
      </div>
    </aside>
  );
}
