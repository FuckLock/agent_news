import { notFound } from "next/navigation";
import { HypothesisDetail } from "@/components/hypotheses/hypothesis-detail";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";
import { migrate } from "@/db/migrate";
import { getHypothesis } from "@/server/repositories/hypothesis-repository";
import { getTodayBriefing } from "@/server/services/event-service";
import { listHypothesisEvidenceTimeline } from "@/server/services/hypothesis-tracking-service";
import { getValidationTasks } from "@/server/services/validation-task-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function HypothesisDetailPage({ params }: PageProps) {
  migrate();
  const { id } = await params;
  const [hypothesis, briefing, evidenceTimeline, validationTasks] = await Promise.all([
    getHypothesis(id),
    getTodayBriefing(),
    listHypothesisEvidenceTimeline(id),
    getValidationTasks({ hypothesisId: id }),
  ]);
  if (!hypothesis) {
    notFound();
  }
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
            <a className="text-xs font-semibold text-[var(--gar-brand)]" href="/hypotheses">
              返回假设库
            </a>
            <HypothesisDetail
              evidenceTimeline={evidenceTimeline}
              hypothesis={hypothesis}
              validationTasks={validationTasks}
            />
          </section>
        </main>
      </div>
    </div>
  );
}
