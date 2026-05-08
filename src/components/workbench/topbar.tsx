import { Suspense } from "react";
import { WorkbenchTopbarClient } from "@/components/workbench/topbar-client";

function TopbarFallback() {
  return (
    <header className="flex min-h-[72px] flex-col gap-3 border-b border-[var(--gar-border)] bg-[var(--gar-surface)] px-4 py-4 lg:flex-row lg:items-center lg:px-6">
      <div className="h-10 w-full animate-pulse rounded-[6px] bg-[var(--gar-surface-alt)] lg:w-[360px]" />
      <div className="flex flex-wrap gap-2 lg:gap-3">
        <div className="h-9 w-24 animate-pulse rounded-[6px] bg-[var(--gar-surface-alt)]" />
        <div className="h-9 w-28 animate-pulse rounded-[6px] bg-[var(--gar-surface-alt)]" />
        <div className="h-9 w-28 animate-pulse rounded-[6px] bg-[var(--gar-surface-alt)]" />
        <div className="h-10 w-20 animate-pulse rounded-[6px] bg-[var(--gar-brand-soft)]" />
      </div>
    </header>
  );
}

export function WorkbenchTopbar() {
  return (
    <Suspense fallback={<TopbarFallback />}>
      <WorkbenchTopbarClient />
    </Suspense>
  );
}
