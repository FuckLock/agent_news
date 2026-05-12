import { ValidationTaskDetail } from "@/components/validation/validation-task-detail";
import { ValidationTaskList } from "@/components/validation/validation-task-list";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { WorkbenchTopbar } from "@/components/workbench/topbar";
import { migrate } from "@/db/migrate";
import { getTodayBriefing } from "@/server/services/event-service";
import { getValidationTasks } from "@/server/services/validation-task-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ValidationTasksPage({ searchParams }: { searchParams?: SearchParams }) {
  migrate();
  const params = searchParams ? await searchParams : {};
  const [tasks, briefing] = await Promise.all([
    getValidationTasks(),
    getTodayBriefing(),
  ]);
  const selectedTaskId = first(params.taskId) ?? tasks[0]?.id;
  const selectedTask = tasks.find((task) => task.id === selectedTaskId);
  const coverageGapText = briefing.coverageGaps.length > 0
    ? `覆盖缺口：${briefing.coverageGaps.join("、")}`
    : "覆盖缺口：暂无关键缺口";

  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <WorkbenchSidebar
          active="validationTasks"
          coverageGapText={coverageGapText}
          sourceStatusText={briefing.sourceStatus.label}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <WorkbenchTopbar />
          <section className="flex flex-1 flex-col gap-5 p-4 lg:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-[22px] font-semibold leading-7">验证任务</h1>
                <p className="text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                  按任务状态补证据，并把验证结果回写到关联假设。
                </p>
              </div>
              <span className="text-xs font-semibold text-[var(--gar-text-muted)]">
                {tasks.length} 条任务
              </span>
            </div>
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
              <ValidationTaskList selectedTaskId={selectedTaskId} tasks={tasks} />
              <ValidationTaskDetail task={selectedTask} />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
