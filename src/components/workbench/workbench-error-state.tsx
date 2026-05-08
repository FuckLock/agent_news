"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

type WorkbenchErrorStateProps = {
  active: "briefing" | "feed";
  error?: Error & { digest?: string };
  reset: () => void;
};

export function WorkbenchErrorState({ active, error, reset }: WorkbenchErrorStateProps) {
  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="flex w-full flex-col gap-[18px] border-b border-[var(--gar-border)] bg-[var(--gar-sidebar)] p-5 lg:min-h-screen lg:w-[248px] lg:border-b-0 lg:border-r">
          <div className="flex h-11 items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-[6px] bg-[var(--gar-brand)] text-sm font-bold text-white">
              GA
            </div>
            <div>
              <p className="text-sm font-semibold">Global Alpha Radar</p>
              <p className="text-[11px] text-[var(--gar-text-secondary)]">研究工作台</p>
            </div>
          </div>
          <nav className="grid gap-1">
            <a
              className={[
                "rounded-[6px] px-3 py-2 text-[13px] font-semibold",
                active === "briefing" ? "bg-white" : "text-[var(--gar-text-secondary)]",
              ].join(" ")}
              href="/"
            >
              今日简报
            </a>
            <a
              className={[
                "rounded-[6px] px-3 py-2 text-[13px] font-semibold",
                active === "feed" ? "bg-white" : "text-[var(--gar-text-secondary)]",
              ].join(" ")}
              href="/feed"
            >
              信息流
            </a>
          </nav>
        </aside>
        <main className="flex min-w-0 flex-1 items-center justify-center p-6">
          <section className="w-full max-w-xl rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle aria-hidden="true" className="mt-1 size-5 text-[var(--gar-danger)]" />
              <div className="min-w-0">
                <h1 className="text-lg font-semibold">工作台读取失败</h1>
                <p className="mt-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                  {error?.message ?? "读取事件、简报或数据源状态时出现异常。"}
                </p>
                {error?.digest ? (
                  <p className="mt-2 text-[11px] text-[var(--gar-text-muted)]">错误编号：{error.digest}</p>
                ) : null}
                <button
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-4 text-[13px] font-semibold text-white"
                  onClick={reset}
                  type="button"
                >
                  <RotateCcw aria-hidden="true" className="size-4" />
                  重试
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
