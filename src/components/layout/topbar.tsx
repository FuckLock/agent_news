import { CalendarDays, Search } from "lucide-react";
import { RefreshButton } from "@/components/layout/refresh-button";

export function Topbar() {
  return (
    <header className="flex min-h-[72px] flex-col gap-3 border-b border-[var(--gar-border)] bg-[var(--gar-surface)] px-4 py-4 lg:flex-row lg:items-center lg:px-6">
      <label className="flex h-10 w-full items-center gap-2 rounded-[6px] bg-[var(--gar-surface-alt)] px-3 text-[13px] text-[var(--gar-text-muted)] lg:w-[360px]">
        <Search aria-hidden="true" className="size-4" />
        <span className="sr-only">搜索</span>
        <input
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-[var(--gar-text-muted)]"
          placeholder="搜索机会、资产、来源"
          type="search"
        />
      </label>

      <div className="flex flex-wrap gap-2 lg:gap-4">
        <button
          className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold"
          type="button"
        >
          <CalendarDays
            aria-hidden="true"
            className="size-4 text-[var(--gar-text-secondary)]"
          />
          今天
        </button>
        <button
          className="inline-flex h-9 items-center rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold"
          type="button"
        >
          1-3 个月
        </button>
        <button
          className="inline-flex h-9 items-center rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold"
          type="button"
        >
          中高风险
        </button>
        <RefreshButton />
      </div>
    </header>
  );
}
