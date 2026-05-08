"use client";

import { ClipboardCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  hypothesisStatuses,
  hypothesisStatusLabel,
  type HypothesisStatus,
} from "@/lib/hypothesis-types";

type ReviewEditorProps = {
  hypothesisId: string;
  status: HypothesisStatus;
};

export function ReviewEditor({ hypothesisId, status }: ReviewEditorProps) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [nextStatus, setNextStatus] = useState(status);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>();

  const submit = async () => {
    setLoading(true);
    setMessage(undefined);

    try {
      const response = await fetch("/api/hypotheses", {
        body: JSON.stringify({ hypothesisId, nextStatus, note }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "复盘记录保存失败。");
      }

      setNote("");
      setMessage("复盘记录已保存。");
      router.refresh();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "复盘记录保存失败。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
      <div className="flex items-start gap-2">
        <ClipboardCheck aria-hidden="true" className="mt-0.5 size-4 text-[var(--gar-brand)]" />
        <div>
          <h2 className="text-[15px] font-semibold">新增复盘记录</h2>
          <p className="mt-1 text-xs leading-5 text-[var(--gar-text-secondary)]">
            记录本次判断依据、新证据和状态变化；原始假设内容不会被覆盖。
          </p>
        </div>
      </div>
      <div className="mt-3 grid gap-2">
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
        <textarea
          className="min-h-[104px] resize-y rounded-[6px] border border-[var(--gar-border)] px-3 py-2 text-[13px] leading-5 outline-none focus:border-[var(--gar-brand)]"
          onChange={(event) => setNote(event.target.value)}
          placeholder="写下本次复盘依据、反方证据或下一步验证动作"
          value={note}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="inline-flex h-10 items-center rounded-[6px] bg-[var(--gar-brand)] px-3 text-[13px] font-semibold text-white disabled:opacity-60"
            disabled={loading || !note.trim()}
            onClick={submit}
            type="button"
          >
            {loading ? "保存中" : "保存复盘"}
          </button>
          {message ? (
            <span className="text-xs font-semibold text-[var(--gar-text-secondary)]">{message}</span>
          ) : null}
        </div>
      </div>
    </section>
  );
}
