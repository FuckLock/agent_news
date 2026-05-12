"use client";

import { BookOpen } from "lucide-react";
import { useMemo, useState } from "react";
import { TermExplainer } from "@/components/learning/term-explainer";
import { assetClassLabel, type EventSummary } from "@/lib/event-types";
import type { LearningNoteView } from "@/lib/learning-types";
import type { InsightCardView } from "@/lib/insight-card-types";

type CardLearningActionsProps = {
  card: InsightCardView;
  selectedEvent?: EventSummary;
};

function words(value: string) {
  return value.match(/[A-Za-z][A-Za-z0-9+.-]{2,}|[\u4e00-\u9fa5]{2,8}/g) ?? [];
}

export function CardLearningActions({ card, selectedEvent }: CardLearningActionsProps) {
  const [message, setMessage] = useState<string>();
  const [saving, setSaving] = useState(false);
  const terms = useMemo(() => {
    const assets = card.hypotheses.flatMap((item) => item.relatedAssets);
    const researchTerms = card.researchQuestions.flatMap(words);
    const eventTerms = selectedEvent?.assetClasses.map((item) => assetClassLabel[item]) ?? [];
    return [...new Set([...assets, ...eventTerms, ...researchTerms])].slice(0, 8);
  }, [card, selectedEvent]);

  const saveNote = async () => {
    const term = terms[0] ?? card.summaryZh.slice(0, 24);
    setSaving(true);
    setMessage(undefined);
    try {
      const response = await fetch("/api/learning", {
        body: JSON.stringify({
          eventClusterId: card.eventClusterId ?? selectedEvent?.id,
          explanation: card.summaryZh,
          insightCardId: card.id,
          opportunityCandidateId: card.opportunityCandidateId,
          sourceType: "insight_card",
          term,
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
      setSaving(false);
    }
  };

  return (
    <section className="grid gap-3 border-t border-[var(--gar-border)] pt-4">
      <button
        className="inline-flex h-10 w-fit items-center gap-2 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold disabled:opacity-60"
        disabled={saving}
        onClick={saveNote}
        type="button"
      >
        <BookOpen aria-hidden="true" className="size-4" />
        {saving ? "保存中" : "保存学习笔记"}
      </button>
      <TermExplainer
        eventClusterId={card.eventClusterId ?? selectedEvent?.id}
        insightCardId={card.id}
        opportunityCandidateId={card.opportunityCandidateId}
        sourceType="insight_card"
        terms={terms}
      />
      {message ? <p className="text-xs font-semibold text-[var(--gar-text-secondary)]">{message}</p> : null}
    </section>
  );
}
