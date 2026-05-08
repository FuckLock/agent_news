import { LearningModeView } from "@/components/learning/learning-mode-view";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";
import { migrate } from "@/db/migrate";
import { getTodayBriefing } from "@/server/services/event-service";
import { listLearningNotes } from "@/server/services/learning-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function LearningPage() {
  migrate();
  const [notes, briefing] = await Promise.all([
    listLearningNotes(),
    getTodayBriefing(),
  ]);
  const coverageGapText = briefing.coverageGaps.length > 0
    ? `覆盖缺口：${briefing.coverageGaps.join("、")}`
    : "覆盖缺口：暂无关键缺口";

  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <WorkbenchSidebar
          active="notes"
          coverageGapText={coverageGapText}
          sourceStatusText={briefing.sourceStatus.label}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <WorkbenchTopbar />
          <section className="flex flex-1 flex-col gap-5 p-4 lg:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-[22px] font-semibold leading-7">学习模式</h1>
                <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                  保存概念解释、投资常识、案例和风险提示，辅助后续假设复盘。
                </p>
              </div>
              <span className="text-xs font-semibold text-[var(--gar-text-muted)]">
                {notes.length} 条学习笔记
              </span>
            </div>
            <LearningModeView initialNotes={notes} />
          </section>
        </main>
      </div>
    </div>
  );
}
