import { AlertTriangle, ExternalLink } from "lucide-react";
import { Tag } from "@/components/ui/tag";
import type { EvidenceTimelineItem } from "@/lib/hypothesis-types";

type EvidenceTimelineProps = {
  items: EvidenceTimelineItem[];
};

const evidenceLabel: Record<string, string> = {
  counterEvidence: "反方证据",
  data: "数据证据",
  manual: "人工证据",
  news: "新闻证据",
  price: "价格证据",
  primary: "一手证据",
};

const gapLabel: Record<string, string> = {
  counter: "反方证据",
  missing: "缺口",
  present: "新增证据",
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("zh-CN", { day: "2-digit", month: "2-digit" }).format(date);
}

export function EvidenceTimeline({ items }: EvidenceTimelineProps) {
  return (
    <section className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
      <div className="mb-3 flex items-center gap-2">
        <AlertTriangle aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
        <h2 className="text-[15px] font-semibold">证据时间线</h2>
      </div>
      <div className="grid gap-3">
        {items.map((item) => (
          <article className="rounded-[6px] bg-[var(--gar-surface-alt)] p-3" key={item.id}>
            <div className="mb-2 flex flex-wrap gap-2">
              <Tag tone={item.gapStatus === "counter" ? "evidence" : "source"}>
                {gapLabel[item.gapStatus] ?? item.gapStatus}
              </Tag>
              <Tag tone="evidence">{evidenceLabel[item.evidenceType] ?? item.evidenceType}</Tag>
              <Tag>{formatDate(item.capturedAt)}</Tag>
            </div>
            {item.url ? (
              <a
                className="inline-flex max-w-full items-center gap-1 text-[13px] font-semibold leading-5 text-[var(--gar-brand)]"
                href={item.url}
                rel="noreferrer"
                target="_blank"
              >
                <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
                <span className="truncate">{item.title}</span>
              </a>
            ) : (
              <p className="text-[13px] font-semibold leading-5">{item.title}</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
