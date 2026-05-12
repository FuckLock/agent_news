"use client";

import { Clock3, Pause, Play, Save, SquarePen } from "lucide-react";
import { useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { opportunityTypeLabel, sensitiveSignalLabel } from "@/lib/opportunity-types";
import {
  scanTaskOutputFieldLabel,
  scanTaskSourceLabel,
  scanTaskStatusLabel,
  type ScanTaskConfig,
  type ScanTaskTemplateConfig,
} from "@/lib/scan-task-types";
import { ScanTaskRuleEditor } from "@/components/scan-tasks/scan-task-rule-editor";
import { ScanTaskTemplateList } from "@/components/scan-tasks/scan-task-template-list";

type ScanTaskViewProps = {
  initialTasks: ScanTaskConfig[];
  templates: ScanTaskTemplateConfig[];
};

function joinList(values: string[]) {
  return values.join("\n");
}

function splitList(value: string) {
  return value.split(/[\n,，]/).map((item) => item.trim()).filter(Boolean);
}

async function readJson(response: Response) {
  const payload: unknown = await response.json();
  return payload as { error?: string; task?: ScanTaskConfig; tasks?: ScanTaskConfig[] };
}

function formatDate(value?: string | null) {
  if (!value) {
    return "暂无";
  }
  return new Intl.DateTimeFormat("zh-CN", { day: "2-digit", hour: "2-digit", minute: "2-digit", month: "2-digit" }).format(new Date(value));
}

function formatMinutes(value: number) {
  if (value === 0) {
    return "手动";
  }
  if (value % 1_440 === 0) {
    return `${value / 1_440} 天`;
  }
  if (value % 60 === 0) {
    return `${value / 60} 小时`;
  }
  return `${value} 分钟`;
}

export function ScanTaskView({ initialTasks, templates }: ScanTaskViewProps) {
  const [tasks, setTasks] = useState(initialTasks);
  const [selectedId, setSelectedId] = useState(initialTasks[0]?.id);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [error, setError] = useState<string>();

  const selected = useMemo(
    () => tasks.find((task) => task.id === selectedId) ?? tasks[0],
    [selectedId, tasks],
  );
  const runningCount = tasks.filter((task) => task.enabled).length;
  const outputText = selected
    ? selected.outputFields.map((field) => scanTaskOutputFieldLabel[field]).join(" · ")
    : "";

  const replaceSelected = (task: ScanTaskConfig) => {
    setTasks((current) => current.map((item) => (item.id === task.id ? task : item)));
  };

  const createFromTemplate = async (templateKey: ScanTaskTemplateConfig["template"]) => {
    setBusy(true); setError(undefined); setNotice(undefined);
    try {
      const response = await fetch("/api/scan-tasks", {
        body: JSON.stringify({ templateKey }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await readJson(response);
      if (!response.ok || !payload.task || !payload.tasks) {
        throw new Error(payload.error ?? "创建失败。");
      }
      setTasks(payload.tasks); setSelectedId(payload.task.id); setNotice("扫描任务已创建。");
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "创建失败。");
    } finally {
      setBusy(false);
    }
  };

  const saveTask = async (task: ScanTaskConfig) => {
    setBusy(true); setError(undefined); setNotice(undefined);
    try {
      const response = await fetch("/api/scan-tasks", {
        body: JSON.stringify(task),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await readJson(response);
      if (!response.ok || !payload.task || !payload.tasks) {
        throw new Error(payload.error ?? "保存失败。");
      }
      setTasks(payload.tasks); setSelectedId(payload.task.id); setNotice("规则已保存。");
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "保存失败。");
    } finally {
      setBusy(false);
    }
  };

  const textArea =
    (key: "keywords" | "regions" | "languages") =>
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      if (selected) {
        replaceSelected({ ...selected, [key]: splitList(event.target.value) });
      }
    };

  return (
    <section className="flex min-h-screen flex-1 flex-col gap-4 bg-[var(--gar-bg)] p-4 lg:p-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[26px] font-bold tracking-normal">扫描任务</h1>
          <p className="mt-1 text-sm text-[var(--gar-text-secondary)]">
            配置系统每天自动找什么、用哪些来源、如何判定机会。
          </p>
        </div>
        <button
          className="inline-flex h-10 w-fit items-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-3.5 text-[13px] font-bold text-white disabled:opacity-60"
          disabled={busy}
          onClick={() => createFromTemplate("custom")}
          type="button"
        >
          <SquarePen aria-hidden="true" className="size-4" />
          新建扫描任务
        </button>
      </header>

      <div className="grid min-h-0 flex-1 gap-5 xl:grid-cols-[430px_minmax(0,1fr)]">
        <aside className="grid content-start gap-3">
          <div className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-3 text-sm font-semibold">
            {runningCount} 个运行中 · {tasks.length} 个任务 · 最近保存：{formatDate(tasks[0]?.updatedAt)}
          </div>
          <div className="grid gap-2">
            {tasks.map((task) => (
              <button
                className={[
                  "rounded-[8px] border bg-[var(--gar-surface)] p-3 text-left",
                  task.id === selected?.id ? "border-[var(--gar-brand)]" : "border-[var(--gar-border)]",
                ].join(" ")}
                key={task.id}
                onClick={() => setSelectedId(task.id)}
                type="button"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-[13px] font-bold">{task.name}</h2>
                  <span className="rounded-[4px] bg-[var(--gar-success-soft)] px-2 py-1 text-[11px] font-bold text-[var(--gar-success)]">
                    {scanTaskStatusLabel[task.enabled ? task.status : "paused"]}
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold text-[var(--gar-text-secondary)]">
                  {task.keywords.slice(0, 4).join(" / ") || "未设置关键词"}
                </p>
                <p className="mt-1 text-xs text-[var(--gar-text-muted)]">
                  {task.sources.map((source) => scanTaskSourceLabel[source]).join(" · ")}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--gar-text-muted)]">
                  <Clock3 aria-hidden="true" className="size-3.5" />
                  每 {formatMinutes(task.refreshFrequencyMinutes)} · 最近 {formatDate(task.lastRunAt)} · 下次 {formatDate(task.nextRunAt)}
                </p>
                {task.lastFailureReason ? (
                  <p className="mt-1 text-xs font-semibold text-[var(--gar-warning)]">
                    最近失败：{task.lastFailureReason}
                  </p>
                ) : null}
              </button>
            ))}
          </div>
          <ScanTaskTemplateList busy={busy} onCreate={createFromTemplate} templates={templates} />
        </aside>

        {selected ? (
          <article className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--gar-text-muted)]">任务规则</p>
                <input
                  className="mt-1 w-full rounded-[6px] border border-transparent bg-transparent text-[24px] font-bold outline-none focus:border-[var(--gar-border)]"
                  onChange={(event) => replaceSelected({ ...selected, name: event.target.value })}
                  value={selected.name}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-[var(--gar-border)] px-3 text-xs font-bold"
                  disabled={busy}
                  onClick={() => saveTask({ ...selected, enabled: !selected.enabled })}
                  type="button"
                >
                  {selected.enabled ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
                  {selected.enabled ? "停用" : "启用"}
                </button>
                <button
                  className="inline-flex h-9 items-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-3 text-xs font-bold text-white disabled:opacity-60"
                  disabled={busy}
                  onClick={() => saveTask(selected)}
                  type="button"
                >
                  <Save aria-hidden="true" className="size-4" />
                  保存规则
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-3">
              <ScanTaskRuleEditor onChange={replaceSelected} task={selected} />
              <div className="grid gap-3 lg:grid-cols-3">
                {(["keywords", "regions", "languages"] as const).map((key) => (
                  <label className="grid gap-1.5 text-xs font-semibold text-[var(--gar-text-secondary)]" key={key}>
                    <span>{key === "keywords" ? "关键词" : key === "regions" ? "地区" : "语言"}</span>
                    <textarea className="min-h-[88px] resize-y rounded-[6px] border border-[var(--gar-border)] px-3 py-2 text-[13px] text-[var(--gar-text-primary)] outline-none focus:border-[var(--gar-brand)]" onChange={textArea(key)} value={joinList(selected[key])} />
                  </label>
                ))}
              </div>
              <div className="rounded-[6px] border border-[var(--gar-border)] p-3">
                <h3 className="text-sm font-bold">自动化流程</h3>
                <div className="mt-3 grid gap-3 lg:grid-cols-3">
                  {selected.automationFlow.map((step) => (
                    <div className="rounded-[6px] border border-[var(--gar-border)] bg-[var(--gar-surface-alt)] p-3" key={step.order}>
                      <p className="text-xs font-bold text-[var(--gar-brand)]">{step.order}. {step.label}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-[6px] border border-[var(--gar-border)] p-3 text-sm font-semibold">
                输出字段：{outputText}
              </div>
              {notice ? <p className="text-sm font-semibold text-[var(--gar-success)]">{notice}</p> : null}
              {error ? <p className="text-sm font-semibold text-[var(--gar-danger)]">{error}</p> : null}
            </div>
          </article>
        ) : (
          <div className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-8 text-sm font-semibold">
            还没有扫描任务，先从默认模板创建一个。
          </div>
        )}
      </div>
      <p className="sr-only">
        {templates.flatMap((item) => item.rules.sensitiveSignals.map((signal) => sensitiveSignalLabel[signal])).join("、")}
        {templates.flatMap((item) => item.opportunityTypes.map((type) => opportunityTypeLabel[type])).join("、")}
      </p>
    </section>
  );
}
