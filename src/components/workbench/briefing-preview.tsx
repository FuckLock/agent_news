import { Database } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ConfidenceTag,
  CycleTag,
  RiskTag,
  SourceTag,
  Tag,
} from "@/components/ui/tag";
import type {
  Confidence,
  Cycle,
  Risk,
  SourceKind,
} from "@/lib/design-tokens";

type FeedItem = {
  source: string;
  score: number;
  title: string;
  summary: string;
  cycle: Cycle;
  risk: Risk;
  confidence: Confidence;
  sourceKind: SourceKind;
};

const feedItems: FeedItem[] = [
  {
    source: "Reuters · 08:42 · Energy",
    score: 82,
    title: "OPEC+ 延长减产讨论升温，油价和通胀预期出现二次传导线索",
    summary:
      "多来源显示能源供给预期收紧，但缺少一手公告与价格确认，适合进入 1-3 个月观察。",
    cycle: "oneToThree",
    risk: "medium",
    confidence: "medium",
    sourceKind: "media",
  },
  {
    source: "FRED · 07:30 · Macro",
    score: 76,
    title: "初请失业金连续三周上行，利率路径预期需要重新校准",
    summary:
      "宏观数据出现边际变化，但仍缺少工资与消费侧验证，暂不直接转成高置信假设。",
    cycle: "threeToTwelve",
    risk: "low",
    confidence: "medium",
    sourceKind: "data",
  },
  {
    source: "SEC EDGAR · 06:15 · Filing",
    score: 69,
    title: "半导体设备公司更新风险披露，出口管制影响链条扩散",
    summary:
      "一手文件确认监管风险仍在，需继续检查订单、地区收入和竞品披露。",
    cycle: "oneToThree",
    risk: "high",
    confidence: "high",
    sourceKind: "official",
  },
];

export function BriefingPreview() {
  return (
    <section className="min-w-0 space-y-4">
      <section className="flex flex-col gap-3 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold text-[var(--gar-brand)]">
            今日简报
          </p>
          <h1 className="mt-1 text-xl font-bold">重点事件、潜在线索与覆盖缺口</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Tag tone="source">6 个来源</Tag>
          <Tag tone="evidence">3 个需跟踪问题</Tag>
          <Tag tone="muted">最近刷新 08:42</Tag>
        </div>
      </section>

      <div className="space-y-3">
        {feedItems.map((item) => (
          <InformationRow item={item} key={item.title} />
        ))}
      </div>

      <EmptyState
        description="启用 RSS、GDELT 或手动链接后，这里会显示新的聚类事件。"
        icon={Database}
        title="等待更多来源覆盖"
      />
    </section>
  );
}

function InformationRow({ item }: { item: FeedItem }) {
  return (
    <article className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="min-w-0 truncate text-[var(--gar-text-muted)]">
          {item.source}
        </span>
        <span className="shrink-0 font-mono font-semibold text-[var(--gar-brand)]">
          优先级 {item.score}
        </span>
      </div>
      <h2 className="mt-2 text-base font-semibold leading-6">{item.title}</h2>
      <p className="mt-2 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
        {item.summary}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <CycleTag cycle={item.cycle} />
        <RiskTag risk={item.risk} />
        <ConfidenceTag confidence={item.confidence} />
        <SourceTag source={item.sourceKind} />
      </div>
    </article>
  );
}
