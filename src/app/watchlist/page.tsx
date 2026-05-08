import { WatchlistView } from "@/components/watchlist/watchlist-view";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";
import { migrate } from "@/db/migrate";
import { getTodayBriefing } from "@/server/services/event-service";
import { listWatchTargetsWithMatches } from "@/server/services/watch-target-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  migrate();
  const [targets, briefing] = await Promise.all([
    listWatchTargetsWithMatches(),
    getTodayBriefing(),
  ]);
  const coverageGapText = briefing.coverageGaps.length > 0
    ? `覆盖缺口：${briefing.coverageGaps.join("、")}`
    : "覆盖缺口：暂无关键缺口";

  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <WorkbenchSidebar
          active="watchlist"
          coverageGapText={coverageGapText}
          sourceStatusText={briefing.sourceStatus.label}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <WorkbenchTopbar />
          <section className="flex flex-1 flex-col gap-5 p-4 lg:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-[22px] font-semibold leading-7">关注列表</h1>
                <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                  管理国家、行业、公司、ETF、商品、加密资产和关键词，并把匹配度写回事件评分。
                </p>
              </div>
              <span className="text-xs font-semibold text-[var(--gar-text-muted)]">
                {targets.length} 个关注对象
              </span>
            </div>
            <WatchlistView initialTargets={targets} />
          </section>
        </main>
      </div>
    </div>
  );
}
