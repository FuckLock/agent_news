import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { BriefingPreview } from "@/components/workbench/briefing-preview";
import { InsightPreview } from "@/components/workbench/insight-preview";
import { ManualLinkEntry } from "@/components/workbench/manual-link-entry";

export function AppShell() {
  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <Sidebar />
        <main className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <section className="grid flex-1 gap-5 p-4 lg:grid-cols-[minmax(0,1fr)_420px] lg:p-6">
            <div className="min-w-0 space-y-4">
              <ManualLinkEntry />
              <BriefingPreview />
            </div>
            <InsightPreview />
          </section>
        </main>
      </div>
    </div>
  );
}
