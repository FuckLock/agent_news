import type {
  Confidence,
  Cycle,
  EvidenceKind,
  Risk,
  SourceKind,
} from "@/lib/design-tokens";

type TagTone =
  | "cycle"
  | "riskLow"
  | "riskMedium"
  | "riskHigh"
  | "confidence"
  | "source"
  | "evidence"
  | "muted";

type TagProps = {
  children: React.ReactNode;
  tone?: TagTone;
};

const toneClassName: Record<TagTone, string> = {
  cycle: "bg-[var(--gar-brand-soft)] text-[var(--gar-brand)]",
  riskLow:
    "border border-[var(--gar-success)] bg-[var(--gar-success-soft)] text-[var(--gar-success)]",
  riskMedium:
    "border border-[var(--gar-warning)] bg-[var(--gar-warning-soft)] text-[var(--gar-warning)]",
  riskHigh:
    "border border-[var(--gar-danger)] bg-[var(--gar-danger-soft)] text-[var(--gar-danger)]",
  confidence: "bg-[var(--gar-cyan-soft)] text-[var(--gar-cyan)]",
  source: "bg-[var(--gar-neutral-soft)] text-[var(--gar-text-secondary)]",
  evidence: "bg-[var(--gar-violet-soft)] text-[var(--gar-violet)]",
  muted: "bg-[var(--gar-surface-alt)] text-[var(--gar-text-muted)]",
};

export function Tag({ children, tone = "muted" }: TagProps) {
  return (
    <span
      className={[
        "inline-flex h-6 shrink-0 items-center rounded-[4px] px-2 text-[11px] font-semibold leading-none",
        toneClassName[tone],
      ].join(" ")}
    >
      {children}
    </span>
  );
}

export function CycleTag({ cycle }: { cycle: Cycle }) {
  const label: Record<Cycle, string> = {
    now: "即时观察",
    oneToThree: "1-3 个月",
    threeToTwelve: "3-12 个月",
    long: "12-36 个月",
  };

  return <Tag tone="cycle">{label[cycle]}</Tag>;
}

export function RiskTag({ risk }: { risk: Risk }) {
  const config: Record<Risk, { label: string; tone: TagTone }> = {
    low: { label: "低风险", tone: "riskLow" },
    medium: { label: "中风险", tone: "riskMedium" },
    high: { label: "高风险", tone: "riskHigh" },
  };

  return <Tag tone={config[risk].tone}>{config[risk].label}</Tag>;
}

export function ConfidenceTag({ confidence }: { confidence: Confidence }) {
  const label: Record<Confidence, string> = {
    low: "低置信",
    medium: "中置信",
    high: "高置信",
  };

  return <Tag tone="confidence">{label[confidence]}</Tag>;
}

export function SourceTag({ source }: { source: SourceKind }) {
  const label: Record<SourceKind, string> = {
    official: "官方机构",
    media: "主流媒体",
    manual: "手动链接",
    data: "宏观数据",
  };

  return <Tag tone="source">{label[source]}</Tag>;
}

export function EvidenceTag({ evidence }: { evidence: EvidenceKind }) {
  const label: Record<EvidenceKind, string> = {
    news: "新闻证据",
    primary: "一手证据",
    data: "数据证据",
    priceMissing: "缺价格证据",
  };

  return <Tag tone="evidence">{label[evidence]}</Tag>;
}
