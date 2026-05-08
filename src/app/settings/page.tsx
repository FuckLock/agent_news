import { Sidebar } from "@/components/layout/sidebar";
import { SourceSettingsView } from "@/components/settings/source-settings-view";
import { listSourceSettingsAction } from "@/server/actions/source-actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const sources = await listSourceSettingsAction();

  return (
    <div className="min-h-screen bg-[var(--gar-bg)] text-[var(--gar-text-primary)]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <Sidebar active="settings" />
        <main className="flex min-w-0 flex-1">
          <SourceSettingsView initialSources={sources} />
        </main>
      </div>
    </div>
  );
}
