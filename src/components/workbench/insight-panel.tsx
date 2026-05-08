"use client";

import { Brain, FileQuestion, RefreshCw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { CardLearningActions } from "@/components/learning/card-learning-actions";
import { EvidenceGapList } from "@/components/workbench/evidence-gap-list";
import { CycleTag, RiskTag, Tag } from "@/components/ui/tag";
import { disclaimerText, type EventSummary } from "@/lib/event-types";
import type { HypothesisView } from "@/lib/hypothesis-types";
import type { InsightCardApiResponse, InsightCardView } from "@/lib/insight-card-types";

type InsightPanelProps = {
  aiConfigured: boolean;
  initialCard?: InsightCardView;
  manualRawItemId?: string;
  selectedEvent?: EventSummary;
};

function sectionTitle(label: string) {
  return <h3 className="text-xs font-semibold text-[var(--gar-text-primary)]">{label}</h3>;
}

export function InsightPanel({
  aiConfigured,
  initialCard,
  manualRawItemId,
  selectedEvent,
}: InsightPanelProps) {
  const [card, setCard] = useState(initialCard);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>();
  const [savedHypothesisId, setSavedHypothesisId] = useState<string>();
  const [savingHypothesis, setSavingHypothesis] = useState(false);
  const hasSelection = Boolean(selectedEvent || manualRawItemId);

  useEffect(() => {
    setCard(initialCard);
    setMessage(undefined);
    setSavedHypothesisId(undefined);
  }, [initialCard, manualRawItemId, selectedEvent?.id]);

  const generate = async (forceRefresh = false) => {
    if (!hasSelection) {
      return;
    }

    setLoading(true);
    setMessage(undefined);

    try {
      const response = await fetch("/api/insight-cards", {
        body: JSON.stringify({
          eventClusterId: selectedEvent?.id,
          forceRefresh,
          manualRawItemId,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await response.json() as InsightCardApiResponse;
      if (!response.ok || !payload.card) {
        throw new Error(payload.error ?? "卡片生成失败。");
      }

      setCard(payload.card);
      setMessage(payload.aiConfigured ? "卡片已生成。" : "已生成本地降级卡片。");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "卡片生成失败。");
    } finally {
      setLoading(false);
    }
  };

  const saveHypothesis = async () => {
    if (!card) {
      return;
    }

    setSavingHypothesis(true);
    setMessage(undefined);

    try {
      const response = await fetch("/api/hypotheses", {
        body: JSON.stringify({ insightCardId: card.id }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await response.json() as {
        error?: string;
        hypothesis?: HypothesisView;
      };
      if (!response.ok || !payload.hypothesis) {
        throw new Error(payload.error ?? "保存假设失败。");
      }

      setSavedHypothesisId(payload.hypothesis.id);
      setMessage("已保存为投资假设。");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "保存假设失败。");
    } finally {
      setSavingHypothesis(false);
    }
  };

  if (!hasSelection) {
    return (
      <aside className="w-full shrink-0 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5 lg:w-[420px]">
        <div className="flex min-h-80 flex-col items-center justify-center gap-3 text-center">
          <FileQuestion aria-hidden="true" className="size-6 text-[var(--gar-brand)]" />
          <h2 className="text-base font-semibold">选择事件生成卡片</h2>
          <p className="max-w-72 text-xs leading-5 text-[var(--gar-text-secondary)]">
            信息流为空时，先刷新采集或添加手动线索。
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-full shrink-0 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5 lg:w-[420px]">
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--gar-brand)]">信息差卡片</p>
            <h2 className="mt-1 text-xl font-semibold leading-7">结构化解读</h2>
          </div>
          <Brain aria-hidden="true" className="size-5 text-[var(--gar-brand)]" />
        </div>

        <section className="grid gap-3 rounded-[8px] bg-[var(--gar-surface-alt)] p-4">
            {selectedEvent ? (
              <div className="flex flex-wrap gap-2">
                <CycleTag cycle={selectedEvent.cycle} />
                <RiskTag risk={selectedEvent.riskLevel} />
                <Tag tone="source">{selectedEvent.priorityScore} 优先级</Tag>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Tag tone="source">手动线索</Tag>
              </div>
            )}
          <h3 className="text-base font-semibold leading-6">
            {selectedEvent?.title ?? card?.sourceLinks[0]?.title ?? "手动线索"}
          </h3>
          <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
            {selectedEvent?.summary ?? card?.summaryZh ?? "线索已保存，可生成结构化信息差卡片。"}
          </p>
        </section>

        {!aiConfigured || card?.generationStatus === "degraded" ? (
          <section className="rounded-[8px] bg-[var(--gar-warning-soft)] p-3 text-xs leading-5 text-[var(--gar-warning)]">
            OpenAI 配置不可用或输出校验失败时，系统只生成低置信度降级卡片。
          </section>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <button
            className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-4 text-[13px] font-semibold text-white disabled:opacity-60"
            disabled={loading}
            onClick={() => generate(false)}
            type="button"
          >
            <Brain aria-hidden="true" className="size-4" />
            {loading ? "生成中" : card ? "读取卡片" : "生成卡片"}
          </button>
          <button
            className="inline-flex h-10 items-center gap-2 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold disabled:opacity-60"
            disabled={loading}
            onClick={() => generate(true)}
            type="button"
          >
            <RefreshCw aria-hidden="true" className={["size-4", loading ? "animate-spin" : ""].join(" ")} />
            重新生成
          </button>
        </div>
        {message ? <p className="text-xs font-semibold text-[var(--gar-text-secondary)]">{message}</p> : null}
        {savedHypothesisId ? (
          <a
            className="text-xs font-semibold text-[var(--gar-brand)]"
            href={`/hypotheses/${savedHypothesisId}`}
          >
            打开已保存假设
          </a>
        ) : null}

        {card ? (
          <>
            <section className="grid gap-2">
              {sectionTitle("中文摘要")}
              <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">{card.summaryZh}</p>
              <div className="flex flex-wrap gap-2">
                <CycleTag cycle={card.cycle} />
                <Tag tone="confidence">{card.confidence === "high" ? "高置信" : card.confidence === "medium" ? "中置信" : "低置信"}</Tag>
              </div>
              <p className="text-xs leading-5 text-[var(--gar-text-muted)]">{card.cycleRationale}</p>
            </section>

            <section className="grid gap-2 border-t border-[var(--gar-border)] pt-4">
              {sectionTitle("事实")}
              {card.facts.map((fact) => (
                <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]" key={fact.claim}>
                  {fact.claim}
                </p>
              ))}
            </section>

            <section className="grid gap-2 border-t border-[var(--gar-border)] pt-4">
              {sectionTitle("推断与假设")}
              {card.inferences.map((item) => (
                <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]" key={item.statement}>
                  {item.statement} · {item.reasoning}
                </p>
              ))}
              {card.hypotheses.map((item) => (
                <p className="text-[13px] font-semibold leading-5" key={item.thesis}>
                  {item.thesis}
                </p>
              ))}
            </section>

            <EvidenceGapList gap={card.evidenceGap} />

            <section className="grid gap-2 border-t border-[var(--gar-border)] pt-4">
              {sectionTitle("下一步研究")}
              <ul className="grid gap-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                {card.researchQuestions.slice(0, 5).map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </section>

            <section className="grid gap-2 border-t border-[var(--gar-border)] pt-4">
              {sectionTitle("风险")}
              {card.risks.slice(0, 5).map((risk) => (
                <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]" key={risk}>
                  {risk}
                </p>
              ))}
            </section>

            <div className="flex flex-wrap gap-2 border-t border-[var(--gar-border)] pt-4">
              <button
                className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-3 text-[13px] font-semibold text-white disabled:opacity-60"
                disabled={savingHypothesis}
                onClick={saveHypothesis}
                title="保存为假设"
                type="button"
              >
                <Save aria-hidden="true" className="size-4" />
                {savingHypothesis ? "保存中" : "保存为假设"}
              </button>
            </div>
            <CardLearningActions card={card} selectedEvent={selectedEvent} />
          </>
        ) : null}

        <p className="border-t border-[var(--gar-border)] pt-4 text-[11px] leading-5 text-[var(--gar-text-muted)]">
          {disclaimerText}
        </p>
      </div>
    </aside>
  );
}
