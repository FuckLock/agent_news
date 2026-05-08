import { HypothesisList } from "@/components/hypotheses/hypothesis-list";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";
import { migrate } from "@/db/migrate";
import { listHypotheses } from "@/server/repositories/hypothesis-repository";
import { getTodayBriefing } from "@/server/services/event-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function HypothesesPage() {
  migrate();
  const [hypotheses, briefing] = await Promise.all([
    listHypotheses(),
    getTodayBriefing(),
  ]);
  const coverageGapText = briefing.coverageGaps.length > 0
    ? `覆盖缺口：${briefing.coverageGaps.join("、")}`
    : "覆盖缺口：暂无关键缺口";

  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <WorkbenchSidebar
          active="hypotheses"
          coverageGapText={coverageGapText}
          sourceStatusText={briefing.sourceStatus.label}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <WorkbenchTopbar />
          <section className="flex flex-1 flex-col gap-5 p-4 lg:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-[22px] font-semibold leading-7">假设库</h1>
                <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                  按状态管理投资假设，保留验证指标、复盘日期和原始 AI 解读。
                </p>
              </div>
              <span className="text-xs font-semibold text-[var(--gar-text-muted)]">
                {hypotheses.length} 条假设
              </span>
            </div>
            <HypothesisList hypotheses={hypotheses} />
          </section>
        </main>
      </div>
    </div>
  );
}
