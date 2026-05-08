import { AlertTriangle, ExternalLink, Inbox } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { CycleTag, RiskTag, Tag } from "@/components/ui/tag";
import {
  assetClassLabel,
  cycleLabel,
  type EventSummary,
} from "@/lib/event-types";

type InformationFeedProps = {
  emptyActionHref?: string;
  emptyActionLabel?: string;
  emptyDescription?: string;
  emptyTitle?: string;
  events: EventSummary[];
  eventHref?: (event: EventSummary) => string;
  selectedEventId?: string;
  title?: string;
};

const sourceTypeLabel: Record<string, string> = {
  fred: "FRED",
  gdelt: "GDELT",
  manual: "手动链接",
  rss: "RSS",
  sec_edgar: "SEC",
  youtube: "YouTube",
};

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "时间未知";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
  }).format(date);
}

function scoreLabel(value: number) {
  return `${Math.round(value)}%`;
}

function sourceLabel(sourceType: string) {
  return sourceTypeLabel[sourceType] ?? sourceType;
}

function EventRow({
  event,
  highlighted,
  href,
}: {
  event: EventSummary;
  highlighted: boolean;
  href?: string;
}) {
  const coverageWarnings = [
    event.coverageGap.priceEvidenceMissing ? "缺价格证据" : undefined,
    event.coverageGap.missingEvidence.includes("primary") ? "缺一手证据" : undefined,
    event.coverageGap.missingEvidence.includes("data") ? "缺数据证据" : undefined,
  ].filter((item): item is string => Boolean(item));

  return (
    <article
      className={[
        "rounded-[8px] border bg-[var(--gar-surface)] p-4",
        highlighted ? "border-[var(--gar-brand)] shadow-sm" : "border-[var(--gar-border)]",
      ].join(" ")}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CycleTag cycle={event.cycle} />
              <RiskTag risk={event.riskLevel} />
              <Tag tone="source">{scoreLabel(event.priorityScore)} 优先级</Tag>
            </div>
            {href ? (
              <a className="block text-base font-semibold leading-6 text-[var(--gar-text-primary)] hover:text-[var(--gar-brand)]" href={href}>
                {event.title}
              </a>
            ) : (
              <h2 className="text-base font-semibold leading-6 text-[var(--gar-text-primary)]">
                {event.title}
              </h2>
            )}
          </div>
          <span className="shrink-0 text-xs text-[var(--gar-text-muted)]">
            {formatTime(event.latestAt)}
          </span>
        </div>

        <p className="line-clamp-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
          {event.summary ?? "该事件暂无摘要，建议先打开来源链接补充事实、时间线和核心主体。"}
        </p>

        <div className="flex flex-wrap gap-2">
          {event.assetClasses.slice(0, 3).map((assetClass) => (
            <Tag key={assetClass}>{assetClassLabel[assetClass]}</Tag>
          ))}
          {event.sourceTypes.slice(0, 4).map((sourceType) => (
            <Tag key={sourceType} tone="source">
              {sourceLabel(sourceType)}
            </Tag>
          ))}
          {event.regions.slice(0, 3).map((region) => (
            <Tag key={region}>{region}</Tag>
          ))}
          {coverageWarnings.map((warning) => (
            <Tag key={warning} tone="evidence">
              {warning}
            </Tag>
          ))}
        </div>

        <div className="grid gap-2 text-[11px] text-[var(--gar-text-secondary)] md:grid-cols-4">
          <span>来源可信度 {scoreLabel(event.sourceCredibilityScore)}</span>
          <span>证据完整度 {scoreLabel(event.evidenceCompletenessScore)}</span>
          <span>关注匹配 {scoreLabel(event.userMatchScore)}</span>
          <span>{cycleLabel[event.cycle]}转化观察</span>
        </div>

        {event.sources.length > 0 ? (
          <div className="flex flex-wrap gap-2 border-t border-[var(--gar-border)] pt-3">
            {event.sources.slice(0, 2).map((source) => (
              <a
                className="inline-flex max-w-full items-center gap-1 truncate text-xs font-semibold text-[var(--gar-brand)]"
                href={source.url ?? "#"}
                key={source.id}
                rel="noreferrer"
                target={source.url ? "_blank" : undefined}
              >
                <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
                <span className="truncate">
                  {sourceLabel(source.sourceType)} · {source.title}
                </span>
              </a>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function InformationFeed({
  emptyActionHref,
  emptyActionLabel,
  emptyDescription = "调整筛选条件，或先刷新采集、添加手动链接来补充事件。",
  emptyTitle = "没有匹配的信息流事件",
  events,
  eventHref,
  selectedEventId,
  title = "信息流",
}: InformationFeedProps) {
  return (
    <section className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold leading-7">{title}</h1>
          <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
            按优先级聚合事件，保留证据缺口、风险等级和转化周期。
          </p>
        </div>
        <span className="text-xs font-semibold text-[var(--gar-text-muted)]">
          {events.length} 个事件
        </span>
      </div>

      {events.length === 0 ? (
        <EmptyState
          actionHref={emptyActionHref}
          actionLabel={emptyActionLabel}
          icon={AlertTriangle}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <div className="grid gap-4">
          {events.map((event, index) => (
            <EventRow
              event={event}
              highlighted={selectedEventId ? event.id === selectedEventId : index === 0}
              href={eventHref?.(event)}
              key={event.id}
            />
          ))}
        </div>
      )}

      <div className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4 text-xs leading-5 text-[var(--gar-text-secondary)]">
        <div className="flex items-start gap-2">
          <Inbox aria-hidden="true" className="mt-0.5 size-4 text-[var(--gar-brand)]" />
          <p>
            事件评分用于排序和学习，不代表收益预测。缺少一手文件、价格数据或多来源交叉验证时，应视为待验证假设。
          </p>
        </div>
      </div>
    </section>
  );
}
