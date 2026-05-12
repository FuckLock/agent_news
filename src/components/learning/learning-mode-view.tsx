"use client";

import { BookOpen, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { LearningNoteView, TermExplanation } from "@/lib/learning-types";

type LearningModeViewProps = {
  initialNotes: LearningNoteView[];
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("zh-CN", { day: "2-digit", month: "2-digit" }).format(date);
}

export function LearningModeView({ initialNotes }: LearningModeViewProps) {
  const [notes, setNotes] = useState(initialNotes);
  const [term, setTerm] = useState("");
  const [explanation, setExplanation] = useState<TermExplanation>();
  const [selectedId, setSelectedId] = useState(initialNotes[0]?.id);
  const [message, setMessage] = useState<string>();
  const [loading, setLoading] = useState(false);
  const selected = useMemo(
    () => notes.find((note) => note.id === selectedId) ?? notes[0],
    [notes, selectedId],
  );

  const explain = async () => {
    if (!term.trim()) {
      setMessage("请输入要解释的术语。");
      return;
    }
    setLoading(true);
    setMessage(undefined);
    try {
      const response = await fetch(`/api/learning?term=${encodeURIComponent(term.trim())}`);
      const payload = await response.json() as { error?: string; explanation?: TermExplanation };
      if (!response.ok || !payload.explanation) {
        throw new Error(payload.error ?? "术语解释失败。");
      }
      setExplanation(payload.explanation);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "术语解释失败。");
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    const value = explanation?.term ?? term.trim();
    if (!value) {
      setMessage("请先输入术语。");
      return;
    }
    setLoading(true);
    setMessage(undefined);
    try {
      const response = await fetch("/api/learning", {
        body: JSON.stringify({ term: value, sourceType: "learning_page" }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await response.json() as { error?: string; note?: LearningNoteView; notes?: LearningNoteView[] };
      if (!response.ok || !payload.note || !payload.notes) {
        throw new Error(payload.error ?? "学习笔记保存失败。");
      }
      setNotes(payload.notes);
      setSelectedId(payload.note.id);
      setMessage("已保存学习笔记。");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "学习笔记保存失败。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="grid flex-1 gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
      <aside className="grid content-start gap-4">
        <div className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
          <div className="mb-3 flex items-center gap-2">
            <Search aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
            <h2 className="text-[15px] font-semibold">术语解释</h2>
          </div>
          <div className="flex gap-2">
            <input
              className="h-10 min-w-0 flex-1 rounded-[6px] border border-[var(--gar-border)] px-3 text-[13px]"
              onChange={(event) => setTerm(event.target.value)}
              placeholder="例如 CPI、ETF、OPEC"
              value={term}
            />
            <button className="h-10 rounded-[6px] bg-[var(--gar-brand)] px-3 text-[13px] font-semibold text-white disabled:opacity-60" disabled={loading} onClick={explain} type="button">
              解释
            </button>
          </div>
          {explanation ? (
            <div className="mt-3 rounded-[6px] bg-[var(--gar-surface-alt)] p-3">
              <p className="text-[13px] font-semibold">{explanation.title}</p>
              <p className="mt-2 text-xs leading-5 text-[var(--gar-text-secondary)]">{explanation.summary}</p>
              <button className="mt-3 inline-flex h-9 items-center gap-2 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-xs font-semibold" disabled={loading} onClick={save} type="button">
                <Plus aria-hidden="true" className="size-3" />
                保存笔记
              </button>
            </div>
          ) : null}
          {message ? <p className="mt-3 text-xs leading-5 text-[var(--gar-text-secondary)]">{message}</p> : null}
        </div>

        <div className="grid gap-2">
          {notes.length === 0 ? (
            <div className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4 text-sm text-[var(--gar-text-secondary)]">
              暂无学习笔记。先解释一个术语，或从信息差卡片保存。
            </div>
          ) : notes.map((note) => (
            <button
              className={[
                "rounded-[8px] border p-3 text-left",
                selected?.id === note.id ? "border-[var(--gar-brand)] bg-white" : "border-[var(--gar-border)] bg-[var(--gar-surface)]",
              ].join(" ")}
              key={note.id}
              onClick={() => setSelectedId(note.id)}
              type="button"
            >
              <p className="text-[13px] font-semibold">{note.title}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--gar-text-secondary)]">{note.explanation}</p>
              <p className="mt-2 text-[11px] text-[var(--gar-text-muted)]">{formatDate(note.createdAt)}</p>
            </button>
          ))}
        </div>
      </aside>

      <article className="min-w-0 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5">
        {selected ? (
          <div className="grid gap-5">
            <div>
              <p className="text-xs font-semibold text-[var(--gar-brand)]">学习笔记</p>
              <h1 className="mt-1 text-xl font-semibold leading-8">{selected.title}</h1>
              <p className="mt-2 text-[13px] leading-6 text-[var(--gar-text-secondary)]">{selected.explanation}</p>
            </div>
            <section className="grid gap-2">
              <h2 className="text-[15px] font-semibold">案例</h2>
              {selected.examples.map((item) => <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]" key={item}>{item}</p>)}
            </section>
            <section className="grid gap-2">
              <h2 className="text-[15px] font-semibold">风险提示</h2>
              {selected.riskTips.map((item) => <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]" key={item}>{item}</p>)}
            </section>
            <p className="border-t border-[var(--gar-border)] pt-4 text-xs text-[var(--gar-text-muted)]">
              来源：{selected.sourceType} · 保存于 {formatDate(selected.createdAt)}
            </p>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              {selected.opportunityCandidateId ? (
                <a className="text-[var(--gar-brand)]" href={`/opportunities?candidateId=${selected.opportunityCandidateId}`}>
                  关联机会候选
                </a>
              ) : null}
              {selected.insightCardId ? <span className="text-[var(--gar-text-muted)]">关联卡片</span> : null}
              {selected.hypothesisId ? (
                <a className="text-[var(--gar-brand)]" href={`/hypotheses/${selected.hypothesisId}`}>
                  关联假设
                </a>
              ) : null}
              {selected.validationTaskId ? (
                <a className="text-[var(--gar-brand)]" href={`/validation-tasks?taskId=${selected.validationTaskId}`}>
                  关联验证任务
                </a>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex min-h-80 flex-col items-center justify-center gap-3 text-center">
            <BookOpen aria-hidden="true" className="size-6 text-[var(--gar-brand)]" />
            <h2 className="text-base font-semibold">选择或创建学习笔记</h2>
            <p className="max-w-sm text-xs leading-5 text-[var(--gar-text-secondary)]">
              学习模式保持研究工作台风格，用来沉淀概念解释、案例和风险提示。
            </p>
          </div>
        )}
      </article>
    </section>
  );
}
