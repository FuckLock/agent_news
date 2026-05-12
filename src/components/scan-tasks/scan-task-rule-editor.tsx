"use client";

import {
  opportunityTypeLabel,
  opportunityTypeValues,
  sensitiveSignalLabel,
  sensitiveSignalValues,
} from "@/lib/opportunity-types";
import type { OpportunityType, SensitiveSignal } from "@/lib/opportunity-types";
import {
  scanTaskOutputFieldLabel,
  scanTaskOutputFieldValues,
  scanTaskSourceLabel,
  scanTaskSourceValues,
} from "@/lib/scan-task-types";
import type { ScanTaskConfig, ScanTaskOutputField, ScanTaskSource } from "@/lib/scan-task-types";

type ScanTaskRuleEditorProps = {
  task: ScanTaskConfig;
  onChange: (task: ScanTaskConfig) => void;
};

function toggle<T extends string>(items: T[], value: T) {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

function SelectedChecklist<T extends string>({
  allValues,
  labels,
  onChange,
  selected,
  title,
}: {
  allValues: readonly T[];
  labels: Record<T, string>;
  onChange: (values: T[]) => void;
  selected: T[];
  title: string;
}) {
  return (
    <fieldset className="rounded-[6px] border border-[var(--gar-border)] p-3">
      <legend className="px-1 text-xs font-bold">{title}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {allValues.map((value) => {
          const active = selected.includes(value);
          return (
            <button
              aria-pressed={active}
              className={[
                "h-8 rounded-[4px] border px-2.5 text-xs font-semibold",
                active
                  ? "border-[var(--gar-brand)] bg-[var(--gar-brand-soft)] text-[var(--gar-brand)]"
                  : "border-[var(--gar-border)] bg-[var(--gar-surface)] text-[var(--gar-text-secondary)]",
              ].join(" ")}
              key={value}
              onClick={() => onChange(toggle(selected, value))}
              type="button"
            >
              {labels[value]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ScanTaskRuleEditor({ onChange, task }: ScanTaskRuleEditorProps) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 lg:grid-cols-2">
        <SelectedChecklist<ScanTaskSource>
          allValues={scanTaskSourceValues}
          labels={scanTaskSourceLabel}
          onChange={(sources) => onChange({ ...task, sources })}
          selected={task.sources}
          title="输入来源"
        />
        <SelectedChecklist<SensitiveSignal>
          allValues={sensitiveSignalValues}
          labels={sensitiveSignalLabel}
          onChange={(sensitiveSignals) =>
            onChange({ ...task, rules: { ...task.rules, sensitiveSignals } })
          }
          selected={task.rules.sensitiveSignals}
          title="敏感判定"
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <SelectedChecklist<OpportunityType>
          allValues={opportunityTypeValues}
          labels={opportunityTypeLabel}
          onChange={(opportunityTypes) => onChange({ ...task, opportunityTypes })}
          selected={task.opportunityTypes}
          title="机会类型偏好"
        />
        <SelectedChecklist<ScanTaskOutputField>
          allValues={scanTaskOutputFieldValues}
          labels={scanTaskOutputFieldLabel}
          onChange={(outputFields) => onChange({ ...task, outputFields })}
          selected={task.outputFields}
          title="输出字段"
        />
      </div>
    </div>
  );
}
