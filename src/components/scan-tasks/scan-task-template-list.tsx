"use client";

import { Plus } from "lucide-react";
import { opportunityTypeLabel, sensitiveSignalLabel } from "@/lib/opportunity-types";
import { scanTaskSourceLabel, type ScanTaskTemplateConfig } from "@/lib/scan-task-types";

type ScanTaskTemplateListProps = {
  busy?: boolean;
  onCreate: (templateKey: ScanTaskTemplateConfig["template"]) => void;
  templates: ScanTaskTemplateConfig[];
};

export function ScanTaskTemplateList({ busy, onCreate, templates }: ScanTaskTemplateListProps) {
  return (
    <section className="grid gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold">默认模板</h2>
        <p className="text-xs text-[var(--gar-text-muted)]">V1 来源边界已内置</p>
      </div>
      <div className="grid gap-2">
        {templates.map((template) => (
          <button
            className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-3 text-left hover:border-[var(--gar-brand)] disabled:opacity-60"
            disabled={busy}
            key={template.template}
            onClick={() => onCreate(template.template)}
            type="button"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[13px] font-bold">{template.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--gar-text-secondary)]">
                  {template.sources.map((source) => scanTaskSourceLabel[source]).join(" / ")}
                </p>
                <p className="mt-1 text-xs text-[var(--gar-text-muted)]">
                  {template.rules.sensitiveSignals.map((signal) => sensitiveSignalLabel[signal]).join("、")}
                  {" · "}
                  {template.opportunityTypes.map((type) => opportunityTypeLabel[type]).join("、")}
                </p>
              </div>
              <Plus aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--gar-brand)]" />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
