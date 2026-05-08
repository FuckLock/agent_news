import { InformationFeed } from "@/components/workbench/information-feed";
import { InsightPanel } from "@/components/workbench/insight-panel";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";
import {
  assetClassValues,
  cycleFilterValues,
  dateRangeValues,
  evidenceFilterValues,
  riskFilterValues,
  type AssetClassFilter,
  type CycleFilter,
  type DateRangeFilter,
  type EventFilters,
  type EvidenceFilter,
  type RiskFilter,
} from "@/lib/event-types";
import { getEventFeed, getTodayBriefing } from "@/server/services/event-service";
import { getCachedInsightCard } from "@/server/services/insight-card-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function oneOf<T extends string>(value: string | undefined, values: readonly T[], fallback: T) {
  return values.includes(value as T) ? (value as T) : fallback;
}

function filtersFromParams(params: Record<string, string | string[] | undefined>): EventFilters {
  const q = first(params.q)?.trim();

  return {
    q: q || undefined,
    dateRange: oneOf(first(params.dateRange), dateRangeValues, "today") as DateRangeFilter,
    cycle: oneOf(first(params.cycle), cycleFilterValues, "all") as CycleFilter,
    risk: oneOf(first(params.risk), riskFilterValues, "all") as RiskFilter,
    assetClass: oneOf(first(params.assetClass), assetClassValues, "all") as AssetClassFilter,
    evidence: oneOf(first(params.evidence), evidenceFilterValues, "all") as EvidenceFilter,
    limit: 100,
  };
}

function eventHref(params: Record<string, string | string[] | undefined>, eventClusterId: string) {
  const next = new URLSearchParams();
  for (const key of ["q", "dateRange", "cycle", "risk", "assetClass", "evidence"]) {
    const value = first(params[key]);
    if (value) {
      next.set(key, value);
    }
  }
  next.set("eventClusterId", eventClusterId);
  return `/feed?${next.toString()}`;
}

export default async function FeedPage({ searchParams }: { searchParams?: SearchParams }) {
  const params = searchParams ? await searchParams : {};
  const filters = filtersFromParams(params);
  const [events, briefing] = await Promise.all([
    getEventFeed(filters),
    getTodayBriefing(),
  ]);
  const manualRawItemId = first(params.manualRawItemId);
  const selectedEventId = manualRawItemId ? undefined : first(params.eventClusterId) ?? events[0]?.id;
  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? events[0];
  const insight = manualRawItemId
    ? await getCachedInsightCard({ manualRawItemId })
    : selectedEvent
      ? await getCachedInsightCard({ eventClusterId: selectedEvent.id })
      : { aiConfigured: false, card: undefined };
  const coverageGapText = briefing.coverageGaps.length > 0
    ? `覆盖缺口：${briefing.coverageGaps.join("、")}`
    : "覆盖缺口：暂无关键缺口";

  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <WorkbenchSidebar
          active="feed"
          coverageGapText={coverageGapText}
          sourceStatusText={briefing.sourceStatus.label}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <WorkbenchTopbar />
          <section className="flex flex-1 flex-col gap-5 p-4 lg:flex-row lg:p-6">
            <InformationFeed
              emptyActionHref="/feed?dateRange=all"
              emptyActionLabel="查看全部日期"
              emptyDescription="当前搜索或筛选组合没有匹配事件。放宽日期、风险或证据条件后再查看。"
              events={events}
              eventHref={(event) => eventHref(params, event.id)}
              selectedEventId={manualRawItemId ? undefined : selectedEvent?.id}
              title="信息流"
            />
            <InsightPanel
              aiConfigured={insight.aiConfigured}
              initialCard={insight.card}
              manualRawItemId={manualRawItemId}
              selectedEvent={manualRawItemId ? undefined : selectedEvent}
            />
          </section>
        </main>
      </div>
    </div>
  );
}
