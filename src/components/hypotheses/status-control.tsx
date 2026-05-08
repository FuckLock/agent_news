"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  hypothesisStatuses,
  hypothesisStatusLabel,
  type HypothesisStatus,
} from "@/lib/hypothesis-types";

type StatusControlProps = {
  hypothesisId: string;
  status: HypothesisStatus;
};

export function StatusControl({ hypothesisId, status }: StatusControlProps) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState(status);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>();

  const updateStatus = async () => {
    setLoading(true);
    setMessage(undefined);

    try {
      const response = await fetch("/api/hypotheses", {
        body: JSON.stringify({ hypothesisId, nextStatus }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "状态更新失败。");
      }

      setMessage("状态已更新。");
      router.refresh();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "状态更新失败。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        className="h-10 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold outline-none focus:border-[var(--gar-brand)]"
        onChange={(event) => setNextStatus(event.target.value as HypothesisStatus)}
        value={nextStatus}
      >
        {hypothesisStatuses.map((item) => (
          <option key={item} value={item}>
            {hypothesisStatusLabel[item]}
          </option>
        ))}
      </select>
      <button
        className="inline-flex h-10 items-center rounded-[6px] bg-[var(--gar-brand)] px-3 text-[13px] font-semibold text-white disabled:opacity-60"
        disabled={loading || nextStatus === status}
        onClick={updateStatus}
        type="button"
      >
        {loading ? "更新中" : "更新状态"}
      </button>
      {message ? (
        <span className="text-xs font-semibold text-[var(--gar-text-secondary)]">{message}</span>
      ) : null}
    </div>
  );
}
