import { ScanTaskView } from "@/components/scan-tasks/scan-task-view";
import { WorkbenchSidebar } from "@/components/workbench/sidebar";
import { listScanTasksAction } from "@/server/actions/scan-task-actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ScanTasksPage() {
  const { tasks, templates } = await listScanTasksAction();

  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <WorkbenchSidebar
          active="scanTasks"
          coverageGapText="覆盖缺口：按扫描任务动态计算"
          sourceStatusText={`${tasks.filter((task) => task.enabled).length} 个扫描任务运行中`}
        />
        <main className="flex min-w-0 flex-1">
          <ScanTaskView initialTasks={tasks} templates={templates} />
        </main>
      </div>
    </div>
  );
}
