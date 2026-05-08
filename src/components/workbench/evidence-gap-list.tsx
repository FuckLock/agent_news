import { AlertTriangle } from "lucide-react";
import { Tag } from "@/components/ui/tag";
import type { InsightEvidenceGap } from "@/lib/insight-card-types";

type EvidenceGapListProps = {
  gap: InsightEvidenceGap;
};

const evidenceLabel: Record<string, string> = {
  data: "数据",
  news: "新闻",
  price: "价格",
  primary: "一手",
};

export function EvidenceGapList({ gap }: EvidenceGapListProps) {
  const missingLabels = [
    ...gap.missingEvidence.map((item) => `缺${evidenceLabel[item] ?? item}证据`),
    ...gap.missingSources.map((item) => `缺来源：${item}`),
    gap.priceEvidenceMissing ? "缺价格证据" : undefined,
  ].filter((item): item is string => Boolean(item));

  return (
    <section className="rounded-[8px] bg-[var(--gar-warning-soft)] p-4">
      <div className="flex items-start gap-2 text-[13px] leading-5 text-[var(--gar-warning)]">
        <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <p>{gap.note}</p>
      </div>
      {missingLabels.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {[...new Set(missingLabels)].slice(0, 8).map((label) => (
            <Tag key={label} tone="evidence">
              {label}
            </Tag>
          ))}
        </div>
      ) : null}
    </section>
  );
}
