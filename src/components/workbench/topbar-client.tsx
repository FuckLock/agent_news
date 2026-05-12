"use client";

import { CalendarDays, Radar, Search, SlidersHorizontal } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { RefreshButton } from "@/components/layout/refresh-button";
import { ExportDialog } from "@/components/export/export-dialog";
import { InboxPopover } from "@/components/notifications/inbox-popover";
import {
  assetClassLabel,
  assetClassValues,
  cycleFilterValues,
  cycleLabel,
  dateRangeValues,
  evidenceFilterLabel,
  evidenceFilterValues,
  riskFilterValues,
  riskLabel,
} from "@/lib/event-types";

type SelectConfig = {
  fallback: string;
  label: string;
  name: string;
  options: Array<{ label: string; value: string }>;
};

const dateRangeLabel: Record<(typeof dateRangeValues)[number], string> = {
  today: "今天",
  week: "近 7 天",
  all: "全部日期",
};

function valueOrFallback<T extends string>(value: string | null, values: readonly T[], fallback: T) {
  return values.includes(value as T) ? (value as T) : fallback;
}

export function WorkbenchTopbarClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(currentQuery);
  const isOpportunityPath = pathname === "/opportunities";

  useEffect(() => {
    setQuery(currentQuery);
  }, [currentQuery]);

  const configs = useMemo<SelectConfig[]>(
    () => [
      {
        fallback: "today",
        label: "日期",
        name: "dateRange",
        options: dateRangeValues.map((value) => ({ label: dateRangeLabel[value], value })),
      },
      {
        fallback: "all",
        label: "周期",
        name: "cycle",
        options: cycleFilterValues.map((value) => ({
          label: value === "all" ? "全部周期" : cycleLabel[value],
          value,
        })),
      },
      {
        fallback: "all",
        label: "资产",
        name: "assetClass",
        options: assetClassValues.map((value) => ({ label: assetClassLabel[value], value })),
      },
      {
        fallback: "all",
        label: "风险",
        name: "risk",
        options: riskFilterValues.map((value) => ({
          label: value === "all" ? "全部风险" : riskLabel[value],
          value,
        })),
      },
      {
        fallback: "all",
        label: "证据",
        name: "evidence",
        options: evidenceFilterValues.map((value) => ({
          label: evidenceFilterLabel[value],
          value,
        })),
      },
    ],
    [],
  );

  const pushParams = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (!value || (key !== "dateRange" && value === "all") || (key === "dateRange" && value === "today")) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }

    const queryString = next.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname);
  };

  return (
    <header className="flex min-h-[72px] flex-col gap-3 border-b border-[var(--gar-border)] bg-[var(--gar-surface)] px-4 py-4 lg:flex-row lg:items-center lg:px-6">
      <form
        className="flex h-10 w-full items-center gap-2 rounded-[6px] bg-[var(--gar-surface-alt)] px-3 text-[13px] text-[var(--gar-text-muted)] lg:w-[360px]"
        onSubmit={(event) => {
          event.preventDefault();
          pushParams({ q: query.trim() });
        }}
      >
        <Search aria-hidden="true" className="size-4" />
        <label className="sr-only" htmlFor="workbench-search">
          {isOpportunityPath ? "搜索机会、信号、类型" : "搜索机会、资产、来源"}
        </label>
        <input
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-[var(--gar-text-muted)]"
          id="workbench-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder={isOpportunityPath ? "搜索机会、信号、类型" : "搜索机会、资产、来源"}
          type="search"
          value={query}
        />
      </form>

      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 lg:gap-3">
        {isOpportunityPath ? (
          <>
            <button
              className={[
                "inline-flex h-9 items-center rounded-[6px] border px-3 text-[13px] font-semibold",
                searchParams.get("priority") === "70"
                  ? "border-[var(--gar-text-primary)] bg-[var(--gar-text-primary)] text-white"
                  : "border-[var(--gar-border)] bg-white text-[var(--gar-text-primary)]",
              ].join(" ")}
              onClick={() => pushParams({ priority: searchParams.get("priority") === "70" ? "" : "70" })}
              type="button"
            >
              优先级 &gt; 70
            </button>
            <button
              className={[
                "inline-flex h-9 items-center rounded-[6px] border px-3 text-[13px] font-semibold",
                searchParams.get("gap") === "1"
                  ? "border-[var(--gar-text-primary)] bg-[var(--gar-text-primary)] text-white"
                  : "border-[var(--gar-border)] bg-white text-[var(--gar-text-primary)]",
              ].join(" ")}
              onClick={() => pushParams({ gap: searchParams.get("gap") === "1" ? "" : "1" })}
              type="button"
            >
              仅看证据缺口
            </button>
            <a
              className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold text-[var(--gar-text-primary)]"
              href="/scan-tasks"
            >
              <Radar aria-hidden="true" className="size-4 text-[var(--gar-text-secondary)]" />
              扫描任务
            </a>
          </>
        ) : configs.map((config, index) => {
          const values = config.options.map((option) => option.value);
          const value = valueOrFallback(searchParams.get(config.name), values, config.fallback);

          return (
            <label
              className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-[var(--gar-border)] bg-white px-2 text-[13px] font-semibold text-[var(--gar-text-primary)]"
              key={config.name}
            >
              {index === 0 ? (
                <CalendarDays aria-hidden="true" className="size-4 text-[var(--gar-text-secondary)]" />
              ) : index === 1 ? (
                <SlidersHorizontal aria-hidden="true" className="size-4 text-[var(--gar-text-secondary)]" />
              ) : null}
              <span className="sr-only">{config.label}</span>
              <select
                className="max-w-[132px] bg-transparent outline-none"
                onChange={(event) => pushParams({ [config.name]: event.target.value })}
                value={value}
              >
                {config.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
        <ExportDialog />
        <InboxPopover />
        <RefreshButton />
      </div>
    </header>
  );
}
