import { InsightPanel } from "@/components/workbench/insight-panel";
import { InsightPreview } from "@/components/workbench/insight-preview";
import { ManualLinkEntry } from "@/components/workbench/manual-link-entry";
import { TodayOpportunitiesPanel } from "@/components/workbench/today-opportunities-panel";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";
import { getTodayBriefing } from "@/server/services/event-service";
import { getCachedInsightCard } from "@/server/services/insight-card-service";
import { getTodayOpportunities } from "@/server/services/opportunity-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function HomePage({ searchParams }: { searchParams?: SearchParams }) {
  const params = searchParams ? await searchParams : {};
  const manualRawItemId = first(params.manualRawItemId);
  const showCard = first(params.showCard) === "1" || Boolean(manualRawItemId);
  const [opportunities, briefing] = await Promise.all([
    getTodayOpportunities({ limit: 12 }),
    getTodayBriefing(),
  ]);
  const selectedCandidateId = first(params.candidateId) ?? opportunities.candidates[0]?.id;
  const selectedCandidate = opportunities.candidates.find(
    (candidate) => candidate.id === selectedCandidateId,
  ) ?? opportunities.candidates[0];
  const insight = manualRawItemId
    ? await getCachedInsightCard({ manualRawItemId })
    : showCard && selectedCandidate
      ? await getCachedInsightCard({ opportunityCandidateId: selectedCandidate.id })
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
              <TodayOpportunitiesPanel
                selectedCandidateId={selectedCandidate?.id}
                summary={opportunities}
              />
              <ManualLinkEntry />
            </div>
            {showCard ? (
              <InsightPanel
                aiConfigured={insight.aiConfigured}
                initialCard={insight.card}
                manualRawItemId={manualRawItemId}
                selectedCandidate={manualRawItemId ? undefined : selectedCandidate}
              />
            ) : (
              <InsightPreview candidate={selectedCandidate} />
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
