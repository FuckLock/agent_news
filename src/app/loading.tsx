import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";

function SkeletonRow({ highlighted = false }: { highlighted?: boolean }) {
  return (
    <div
      className={[
        "h-36 animate-pulse rounded-[8px] border bg-[var(--gar-surface)] p-4",
        highlighted ? "border-[var(--gar-brand)]" : "border-[var(--gar-border)]",
      ].join(" ")}
    >
      <div className="mb-4 h-4 w-40 rounded bg-[var(--gar-surface-alt)]" />
      <div className="mb-3 h-5 w-3/4 rounded bg-[var(--gar-surface-alt)]" />
      <div className="h-4 w-full rounded bg-[var(--gar-surface-alt)]" />
      <div className="mt-2 h-4 w-2/3 rounded bg-[var(--gar-surface-alt)]" />
    </div>
  );
}

export default function Loading() {
  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <WorkbenchSidebar active="briefing" sourceStatusText="读取中" coverageGapText="覆盖缺口：读取中" />
        <main className="flex min-w-0 flex-1 flex-col">
          <WorkbenchTopbar />
          <section className="flex flex-1 flex-col gap-5 p-4 lg:flex-row lg:p-6">
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5">
                <p className="text-lg font-semibold">正在抓取最新消息</p>
                <p className="mt-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                  读取新闻、公告、市场价格与视频元数据，随后进入敏感信号识别和机会评分。
                </p>
                <div className="mt-32 h-2 overflow-hidden rounded-full bg-[var(--gar-surface-alt)]">
                  <div className="h-full w-2/3 animate-pulse rounded-full bg-[var(--gar-brand)]" />
                </div>
              </div>
              <SkeletonRow highlighted />
              <SkeletonRow />
              <SkeletonRow />
            </div>
            <div className="h-[520px] w-full shrink-0 animate-pulse rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] lg:w-[420px]" />
          </section>
        </main>
      </div>
    </div>
  );
}
