import { InformationFeed } from "@/components/workbench/information-feed";
import { InsightPanel } from "@/components/workbench/insight-panel";
import { ManualLinkEntry } from "@/components/workbench/manual-link-entry";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";
import { getTodayBriefing } from "@/server/services/event-service";
import { getCachedInsightCard } from "@/server/services/insight-card-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function HomePage({ searchParams }: { searchParams?: SearchParams }) {
  const briefing = await getTodayBriefing();
  const params = searchParams ? await searchParams : {};
  const manualRawItemId = first(params.manualRawItemId);
  const selectedEventId = manualRawItemId ? undefined : first(params.eventClusterId) ?? briefing.topEvents[0]?.id;
  const selectedEvent = briefing.topEvents.find((event) => event.id === selectedEventId) ?? briefing.topEvents[0];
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
          active="briefing"
          coverageGapText={coverageGapText}
          sourceStatusText={briefing.sourceStatus.label}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <WorkbenchTopbar />
          <section className="flex flex-1 flex-col gap-5 p-4 lg:flex-row lg:p-6">
            <div className="flex min-w-0 flex-1 flex-col gap-5">
              <ManualLinkEntry />
              <InformationFeed
                emptyActionHref="/settings"
                emptyActionLabel="检查数据源"
                emptyDescription="今日还没有可用事件。刷新采集或添加手动链接后，系统会自动聚类并生成简报。"
                emptyTitle="今日简报暂无事件"
                events={briefing.topEvents}
                eventHref={(event) => `/?eventClusterId=${encodeURIComponent(event.id)}`}
                selectedEventId={manualRawItemId ? undefined : selectedEvent?.id}
                title="今日重点事件"
              />
            </div>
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
