"use client";

import { Link2, Save } from "lucide-react";
import { useState } from "react";

export function ManualLinkEntry() {
  const [url, setUrl] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastRawItemId, setLastRawItemId] = useState<string>();
  const [message, setMessage] = useState<string>();

  const submit = async () => {
    setLoading(true);
    setMessage(undefined);

    try {
      const response = await fetch("/api/manual-links", {
        body: JSON.stringify({ url, summary }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await response.json() as {
        itemsWritten?: number;
        opportunityGeneration?: {
          candidatesCreated: number;
          candidatesUpdated: number;
        };
        rawItemId?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "保存失败。");
      }

      setUrl("");
      setSummary("");
      setLastRawItemId(payload.rawItemId);
      setMessage(
        `已保存 ${payload.itemsWritten ?? 1} 条手动线索；机会候选新增 ${payload.opportunityGeneration?.candidatesCreated ?? 0}、更新 ${payload.opportunityGeneration?.candidatesUpdated ?? 0}。`,
      );
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "保存失败。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <div className="flex size-[42px] shrink-0 items-center justify-center rounded-[6px] bg-[var(--gar-brand-soft)] text-[var(--gar-brand)]">
          <Link2 aria-hidden="true" className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold">手动添加线索</h2>
          <p className="mt-1 text-xs text-[var(--gar-text-secondary)]">
            粘贴新闻、公告、研究或 YouTube 链接，先保存为原始信息，后续进入 AI 卡片生成队列。
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-2 lg:grid-cols-[minmax(0,1fr)_220px]">
        <input
          className="h-10 rounded-[6px] border border-[var(--gar-border)] px-3 text-[13px] outline-none focus:border-[var(--gar-brand)]"
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://..."
          type="url"
          value={url}
        />
        <button
          className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-3 text-[13px] font-semibold text-white disabled:opacity-60"
          disabled={loading || !url.trim()}
          onClick={submit}
          title="保存手动线索"
          type="button"
        >
          <Save aria-hidden="true" className="size-4" />
          {loading ? "保存中" : "保存线索"}
        </button>
      </div>

      <textarea
        className="mt-2 min-h-[64px] w-full resize-y rounded-[6px] border border-[var(--gar-border)] px-3 py-2 text-[13px] outline-none focus:border-[var(--gar-brand)]"
        onChange={(event) => setSummary(event.target.value)}
        placeholder="可选：补充你看到的重点、疑问或初步判断"
        value={summary}
      />
      {message ? (
        <p className="mt-2 text-xs font-semibold text-[var(--gar-text-secondary)]">{message}</p>
      ) : null}
      {lastRawItemId ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            className="inline-flex h-9 items-center rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-xs font-semibold"
            href={`/?manualRawItemId=${encodeURIComponent(lastRawItemId)}`}
          >
            生成这条线索的卡片
          </a>
          <a
            className="inline-flex h-9 items-center rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-xs font-semibold"
            href="/opportunities?gap=1"
          >
            查看机会候选
          </a>
        </div>
      ) : null}
    </section>
  );
}
