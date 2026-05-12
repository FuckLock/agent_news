"use client";

import { AlertTriangle, CircleOff, PlugZap, RotateCcw, ShieldAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Sidebar, type NavKey } from "@/components/layout/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";

type WorkbenchErrorStateProps = {
  active: NavKey;
  error?: Error & { digest?: string };
  reset: () => void;
};

type ErrorVariant = "insufficientEvidence" | "noHighConfidence" | "partialSources" | "readFailure";

const stateCopy: Record<ErrorVariant, {
  actionHref?: string;
  actionLabel?: string;
  border: string;
  description: string;
  icon: LucideIcon;
  sourceStatusText: string;
  title: string;
}> = {
  insufficientEvidence: {
    actionHref: "/settings",
    actionLabel: "补充验证来源",
    border: "border-[var(--gar-danger)]",
    description: "当前只有单一或低可信来源，缺少价格、订单、公告或反证材料。系统保留线索，但不输出投资结论。",
    icon: ShieldAlert,
    sourceStatusText: "不能生成机会结论",
    title: "不能生成投资结论",
  },
  noHighConfidence: {
    actionHref: "/scan-tasks",
    actionLabel: "调整扫描规则",
    border: "border-[var(--gar-border)]",
    description: "最新扫描没有同时满足敏感信号、价值路径和证据强度的机会。可以放宽关键词或补充一手来源。",
    icon: CircleOff,
    sourceStatusText: "暂无高可信机会",
    title: "暂无高可信机会",
  },
  partialSources: {
    actionHref: "/settings",
    actionLabel: "查看来源设置",
    border: "border-[var(--gar-warning)]",
    description: "部分连接器超时、配额不足或未配置，本次评分已降级。已接入来源仍可继续生成待验证线索。",
    icon: PlugZap,
    sourceStatusText: "部分来源不可用",
    title: "部分来源不可用",
  },
  readFailure: {
    border: "border-[var(--gar-danger)]",
    description: "读取事件、简报或数据源状态时出现异常。请重试；若仍失败，先检查数据库迁移和来源配置。",
    icon: AlertTriangle,
    sourceStatusText: "工作台读取失败",
    title: "工作台读取失败",
  },
};

function variantFrom(error?: Error) {
  const message = error?.message ?? "";
  if (/证据|evidence|coverage|结论|投资/.test(message)) {
    return "insufficientEvidence";
  }
  if (/暂无|empty|no high|候选/.test(message)) {
    return "noHighConfidence";
  }
  if (/source|connector|来源|连接器|配额|quota|降级/.test(message)) {
    return "partialSources";
  }
  return "readFailure";
}

export function WorkbenchErrorState({ active, error, reset }: WorkbenchErrorStateProps) {
  const copy = stateCopy[variantFrom(error)];
  const Icon = copy.icon;

  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <Sidebar
          active={active}
          coverageGapText="覆盖缺口：需要补充一手证据 / 价格数据 / 反证材料"
          sourceStatusText={copy.sourceStatusText}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <WorkbenchTopbar />
          <section className="flex flex-1 items-center justify-center p-6">
            <div className={["w-full max-w-xl rounded-[8px] border bg-[var(--gar-surface)] p-6", copy.border].join(" ")}>
              <div className="flex items-start gap-3">
                <Icon aria-hidden="true" className="mt-1 size-5 text-[var(--gar-danger)]" />
                <div className="min-w-0">
                  <h1 className="text-lg font-semibold">{copy.title}</h1>
                  <p className="mt-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                    {error?.message ?? copy.description}
                  </p>
                  {error?.message ? (
                    <p className="mt-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">{copy.description}</p>
                  ) : null}
                  {error?.digest ? (
                    <p className="mt-2 text-[11px] text-[var(--gar-text-muted)]">错误编号：{error.digest}</p>
                  ) : null}
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-4 text-[13px] font-semibold text-white"
                      onClick={reset}
                      type="button"
                    >
                      <RotateCcw aria-hidden="true" className="size-4" />
                      重试
                    </button>
                    {copy.actionHref && copy.actionLabel ? (
                      <a
                        className="inline-flex h-10 items-center rounded-[6px] border border-[var(--gar-border)] bg-white px-4 text-[13px] font-semibold"
                        href={copy.actionHref}
                      >
                        {copy.actionLabel}
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
