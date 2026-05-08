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
              <div className="h-28 animate-pulse rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)]" />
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
