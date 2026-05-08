import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from "lucide-react";
import { CycleTag, RiskTag, Tag } from "@/components/ui/tag";
import { cycleLabel, type EventSummary, type TodayBriefing } from "@/lib/event-types";

type BriefingPanelProps = {
  briefing: TodayBriefing;
};

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "刚刚生成";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
  }).format(date);
}

function score(value: number) {
  return Math.round(value);
}

function EventMiniList({ events, title }: { events: EventSummary[]; title: string }) {
  if (events.length === 0) {
    return null;
  }

  return (
    <section className="border-t border-[var(--gar-border)] pt-4">
      <h3 className="text-xs font-semibold text-[var(--gar-text-primary)]">{title}</h3>
      <div className="mt-3 grid gap-3">
        {events.map((event) => (
          <div className="grid gap-1" key={event.id}>
            <p className="line-clamp-2 text-[13px] font-semibold leading-5">{event.title}</p>
            <div className="flex flex-wrap gap-2">
              <CycleTag cycle={event.cycle} />
              <RiskTag risk={event.riskLevel} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function BriefingPanel({ briefing }: BriefingPanelProps) {
  const primary = briefing.topEvents[0];
  const missingEvidence = primary?.coverageGap.missingEvidence ?? [];

  return (
    <aside className="w-full shrink-0 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5 lg:w-[420px]">
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--gar-brand)]">今日简报</p>
            <h2 className="mt-1 text-xl font-semibold leading-7">重点解释与验证路径</h2>
          </div>
          <span className="shrink-0 text-[11px] text-[var(--gar-text-muted)]">
            {formatTime(briefing.generatedAt)}
          </span>
        </div>

        <section className="rounded-[8px] bg-[var(--gar-surface-alt)] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--gar-text-secondary)]">
            <CheckCircle2 aria-hidden="true" className="size-4 text-[var(--gar-success)]" />
            {briefing.sourceStatus.label}
          </div>
          {briefing.coverageGaps.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {briefing.coverageGaps.map((gap) => (
                <Tag key={gap} tone="evidence">
                  {gap}
                </Tag>
              ))}
            </div>
          ) : null}
        </section>

        {primary ? (
          <section className="grid gap-3">
            <div className="flex flex-wrap gap-2">
              <CycleTag cycle={primary.cycle} />
              <RiskTag risk={primary.riskLevel} />
              <Tag tone="source">{score(primary.priorityScore)} 优先级</Tag>
            </div>
            <h3 className="text-base font-semibold leading-6">{primary.title}</h3>
            <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
              {primary.summary ?? "该事件需要进一步补充事实摘要。"}
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <span>可信度 {score(primary.sourceCredibilityScore)}%</span>
              <span>完整度 {score(primary.evidenceCompletenessScore)}%</span>
              <span>资产相关 {score(primary.assetRelevanceScore)}%</span>
              <span>{cycleLabel[primary.cycle]}</span>
            </div>
          </section>
        ) : (
          <section className="rounded-[8px] bg-[var(--gar-warning-soft)] p-4 text-[13px] leading-5 text-[var(--gar-warning)]">
            暂无今日事件。先刷新采集或添加手动链接后，简报会自动从事件簇生成。
          </section>
        )}

        {missingEvidence.length > 0 ? (
          <section className="rounded-[8px] bg-[var(--gar-warning-soft)] p-4 text-[13px] leading-5 text-[var(--gar-warning)]">
            <div className="flex items-start gap-2">
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <p>
                当前重点事件缺少 {missingEvidence.join("、")} 证据，不能直接转化为交易结论。
              </p>
            </div>
          </section>
        ) : null}

        <EventMiniList events={briefing.potentialLeads} title="潜在线索" />
        <EventMiniList events={briefing.riskEvents} title="风险事件" />

        {briefing.followUpQuestions.length > 0 ? (
          <section className="border-t border-[var(--gar-border)] pt-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold">
              <HelpCircle aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
              需要跟踪的问题
            </h3>
            <ul className="mt-3 grid gap-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
              {briefing.followUpQuestions.slice(0, 4).map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {briefing.sourceStatus.degradedSources.length > 0 ? (
          <section className="border-t border-[var(--gar-border)] pt-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold">
              <ShieldAlert aria-hidden="true" className="size-4 text-[var(--gar-warning)]" />
              连接器降级
            </h3>
            <div className="mt-3 grid gap-2 text-[13px] text-[var(--gar-text-secondary)]">
              {briefing.sourceStatus.degradedSources.map((source) => (
                <p key={`${source.name}-${source.status}`}>
                  {source.name} · {source.status}
                  {source.reason ? ` · ${source.reason}` : ""}
                </p>
              ))}
            </div>
          </section>
        ) : null}

        <p className="border-t border-[var(--gar-border)] pt-4 text-[11px] leading-5 text-[var(--gar-text-muted)]">
          {briefing.disclaimer}
        </p>
      </div>
    </aside>
  );
}
