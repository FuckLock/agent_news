import { OpportunityFeed, type OpportunityFeedFilters } from "@/components/workbench/opportunity-feed";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";
import { getTodayBriefing } from "@/server/services/event-service";
import { getTodayOpportunities } from "@/server/services/opportunity-service";
import type { OpportunityCandidateView } from "@/lib/opportunity-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function filtersFromParams(params: Record<string, string | string[] | undefined>): OpportunityFeedFilters {
  const priority = Number(first(params.priority));
  return {
    gapOnly: first(params.gap) === "1",
    minScore: Number.isFinite(priority) && priority > 0 ? priority : undefined,
    q: first(params.q)?.trim() || undefined,
  };
}

function searchableText(candidate: OpportunityCandidateView) {
  return [
    candidate.title,
    candidate.summary,
    candidate.sensitiveSignals.join(" "),
    candidate.opportunityTypes.join(" "),
    candidate.impactObjects.join(" "),
    candidate.valuePath.transmission,
    candidate.evidenceGap.missingEvidence.join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function filterCandidates(candidates: OpportunityCandidateView[], filters: OpportunityFeedFilters) {
  const query = filters.q?.toLowerCase();
  return candidates.filter((candidate) => {
    const scoreMatches = !filters.minScore || candidate.score.total >= filters.minScore;
    const gapMatches = !filters.gapOnly ||
      candidate.evidenceGap.missingEvidence.length > 0 ||
      candidate.evidenceGap.counterEvidenceMissing;
    const queryMatches = !query || searchableText(candidate).includes(query);

    return scoreMatches && gapMatches && queryMatches;
  });
}

export default async function OpportunitiesPage({ searchParams }: { searchParams?: SearchParams }) {
  const params = searchParams ? await searchParams : {};
  const filters = filtersFromParams(params);
  const [opportunities, briefing] = await Promise.all([
    getTodayOpportunities({ limit: 120 }),
    getTodayBriefing(),
  ]);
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
          <section className="flex flex-1 p-4 lg:p-6">
            <OpportunityFeed
              candidates={filterCandidates(opportunities.candidates, filters)}
              filters={filters}
              summary={opportunities}
            />
          </section>
        </main>
      </div>
    </div>
  );
}
