"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { hypothesisStatusLabel, hypothesisStatuses, type HypothesisStatus } from "@/lib/hypothesis-types";

type ExportScope = "briefing" | "hypotheses";
type ExportFormat = "markdown" | "csv";

export function ExportDialog() {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<ExportScope>("briefing");
  const [format, setFormat] = useState<ExportFormat>("markdown");
  const [status, setStatus] = useState<HypothesisStatus | "all">("all");

  const href = () => {
    const params = new URLSearchParams({ format });
    if (scope === "briefing") {
      params.set("date", new Date().toISOString().slice(0, 10));
      return `/api/export/briefing?${params.toString()}`;
    }
    if (status !== "all") {
      params.set("status", status);
    }
    return `/api/export/hypotheses?${params.toString()}`;
  };

  return (
    <div className="relative">
      <button
        aria-expanded={open}
        aria-label="导出"
        className="inline-flex h-10 items-center gap-2 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <Download aria-hidden="true" className="size-4" />
        导出
      </button>
      {open ? (
        <section className="absolute right-0 z-20 mt-2 grid w-[320px] gap-3 rounded-[8px] border border-[var(--gar-border)] bg-white p-3 shadow-lg">
          <h2 className="text-sm font-semibold">导出研究资料</h2>
          <label className="grid gap-1 text-xs font-semibold">
            范围
            <select className="h-10 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px]" onChange={(event) => setScope(event.target.value as ExportScope)} value={scope}>
              <option value="briefing">今日简报</option>
              <option value="hypotheses">假设集合</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            格式
            <select className="h-10 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px]" onChange={(event) => setFormat(event.target.value as ExportFormat)} value={format}>
              <option value="markdown">Markdown</option>
              <option value="csv">CSV</option>
            </select>
          </label>
          {scope === "hypotheses" ? (
            <label className="grid gap-1 text-xs font-semibold">
              假设状态
              <select className="h-10 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px]" onChange={(event) => setStatus(event.target.value as HypothesisStatus | "all")} value={status}>
                <option value="all">全部状态</option>
                {hypothesisStatuses.map((item) => (
                  <option key={item} value={item}>{hypothesisStatusLabel[item]}</option>
                ))}
              </select>
            </label>
          ) : null}
          <a
            className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[var(--gar-brand)] px-3 text-[13px] font-semibold text-white"
            href={href()}
          >
            下载文件
          </a>
          <p className="text-[11px] leading-5 text-[var(--gar-text-secondary)]">
            导出前会执行脱敏检查，只包含结构化摘要、复盘记录和来源链接。
          </p>
        </section>
      ) : null}
    </div>
  );
}
