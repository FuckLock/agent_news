"use client";

import { BookOpen, X } from "lucide-react";
import { useState } from "react";
import type { LearningNoteView, TermExplanation } from "@/lib/learning-types";

type TermExplainerProps = {
  eventClusterId?: string | null;
  hypothesisId?: string | null;
  insightCardId?: string | null;
  opportunityCandidateId?: string | null;
  sourceType: string;
  terms: string[];
  validationTaskId?: string | null;
};

export function TermExplainer({
  eventClusterId,
  hypothesisId,
  insightCardId,
  opportunityCandidateId,
  sourceType,
  terms,
  validationTaskId,
}: TermExplainerProps) {
  const [activeTerm, setActiveTerm] = useState<string>();
  const [explanation, setExplanation] = useState<TermExplanation>();
  const [message, setMessage] = useState<string>();
  const [loading, setLoading] = useState(false);
  const visibleTerms = [...new Set(terms.map((term) => term.trim()).filter(Boolean))].slice(0, 8);

  if (visibleTerms.length === 0) {
    return null;
  }

  const explain = async (term: string) => {
    setActiveTerm(term);
    setLoading(true);
    setMessage(undefined);
    try {
      const response = await fetch(`/api/learning?term=${encodeURIComponent(term)}`);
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
    if (!activeTerm) {
      return;
    }
    setLoading(true);
    setMessage(undefined);
    try {
      const response = await fetch("/api/learning", {
        body: JSON.stringify({
          eventClusterId,
          hypothesisId,
          insightCardId,
          opportunityCandidateId,
          sourceType,
          term: activeTerm,
          validationTaskId,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await response.json() as { error?: string; note?: LearningNoteView };
      if (!response.ok || !payload.note) {
        throw new Error(payload.error ?? "学习笔记保存失败。");
      }
      setMessage("已保存到学习笔记。");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "学习笔记保存失败。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="grid gap-3 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
      <div className="flex items-center gap-2">
        <BookOpen aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
        <h2 className="text-[15px] font-semibold">相关概念</h2>
      </div>
      <div className="flex flex-wrap gap-2">
        {visibleTerms.map((term) => (
          <button
            className="rounded-[6px] border border-[var(--gar-border)] bg-white px-3 py-2 text-xs font-semibold hover:border-[var(--gar-brand)]"
            key={term}
            onClick={() => explain(term)}
            type="button"
          >
            {term}
          </button>
        ))}
      </div>
      {activeTerm ? (
        <div className="rounded-[8px] bg-[var(--gar-surface-alt)] p-3">
          <div className="mb-2 flex items-start justify-between gap-2">
            <p className="text-[13px] font-semibold">{explanation?.title ?? activeTerm}</p>
            <button aria-label="关闭术语解释" onClick={() => setActiveTerm(undefined)} type="button">
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          {loading && !explanation ? (
            <p className="text-xs text-[var(--gar-text-secondary)]">解释中</p>
          ) : explanation ? (
            <div className="grid gap-2 text-xs leading-5 text-[var(--gar-text-secondary)]">
              <p>{explanation.summary}</p>
              <p>常识：{explanation.investingBasics.join(" ")}</p>
              <p>风险：{explanation.riskTips.join(" ")}</p>
              <button className="mt-1 h-9 rounded-[6px] bg-[var(--gar-brand)] px-3 font-semibold text-white disabled:opacity-60" disabled={loading} onClick={save} type="button">
                保存学习笔记
              </button>
            </div>
          ) : null}
          {message ? <p className="mt-2 text-xs font-semibold text-[var(--gar-text-secondary)]">{message}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
