"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function RefreshButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>();

  const refresh = async () => {
    setLoading(true);
    setMessage(undefined);

    try {
      const response = await fetch("/api/ingest/refresh", { method: "POST" });
      const payload = await response.json() as {
        jobId?: string;
        itemsWritten?: number;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "刷新失败。");
      }

      setMessage(`任务 ${payload.jobId?.slice(0, 8)} · 写入 ${payload.itemsWritten ?? 0} 条`);
      router.refresh();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "刷新失败。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-4 text-[13px] font-semibold text-white disabled:opacity-60"
        disabled={loading}
        onClick={refresh}
        title="重新扫描"
        type="button"
      >
        <RefreshCw aria-hidden="true" className={["size-4", loading ? "animate-spin" : ""].join(" ")} />
        {loading ? "扫描中" : "重新扫描"}
      </button>
      {message ? (
        <span className="hidden max-w-[220px] truncate text-xs text-[var(--gar-text-secondary)] xl:inline">
          {message}
        </span>
      ) : null}
    </div>
  );
}
