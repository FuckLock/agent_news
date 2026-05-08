import {
  AlertTriangle,
  Bell,
  BookOpen,
  BookmarkPlus,
  CircleHelp,
  FileText,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EvidenceTag } from "@/components/ui/tag";
import type { EvidenceKind } from "@/lib/design-tokens";

const evidenceItems: Array<{ label: string; kind: EvidenceKind }> = [
  { label: "多来源新闻已覆盖", kind: "news" },
  { label: "SEC 文件提供一手证据", kind: "primary" },
  { label: "FRED 宏观数据可验证", kind: "data" },
  { label: "缺少价格证据", kind: "priceMissing" },
];

export function InsightPreview() {
  return (
    <aside className="min-w-0 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[var(--gar-brand)]">
            信息差卡片
          </p>
          <h2 className="mt-1 text-lg font-bold leading-6">
            能源供给预期对通胀交易的二次影响
          </h2>
        </div>
        <Button icon={BookmarkPlus} title="保存为假设" variant="secondary">
          保存
        </Button>
      </div>

      <PanelSection icon={FileText} title="事实">
        多家媒体报道 OPEC+ 正讨论延长减产。当前只有新闻证据，缺少官方公告和价格确认。
      </PanelSection>
      <PanelSection icon={TrendingUp} title="推断">
        如果供给预期继续收紧，能源价格可能先影响通胀预期，再传导到利率敏感资产。
      </PanelSection>
      <PanelSection icon={CircleHelp} title="下一步研究">
        检查 OPEC 官方公告、WTI 价格、能源 ETF 成交量和美国通胀预期数据。
      </PanelSection>

      <div className="mt-4 space-y-2">
        <h3 className="text-sm font-semibold">证据缺口</h3>
        <div className="flex flex-wrap gap-2">
          {evidenceItems.map((item) => (
            <EvidenceTag evidence={item.kind} key={item.label} />
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-[8px] border border-[var(--gar-warning)] bg-[var(--gar-warning-soft)] p-3">
        <div className="flex gap-2">
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-[var(--gar-warning)]"
          />
          <p className="text-xs leading-5 text-[var(--gar-text-secondary)]">
            仅用于学习研究，不构成投资建议。价格证据缺失时不得生成买入、卖出或仓位建议。
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button icon={Sparkles} title="生成学习笔记" variant="primary">
          学习笔记
        </Button>
        <Button icon={BookOpen} title="查看相关概念" variant="secondary">
          相关概念
        </Button>
        <Button icon={Bell} title="添加跟踪提醒" variant="ghost">
          跟踪
        </Button>
      </div>
    </aside>
  );
}

function PanelSection({
  children,
  icon: Icon,
  title,
}: {
  children: React.ReactNode;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <section className="mt-4 border-t border-[var(--gar-border)] pt-4">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <Icon aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
        {title}
      </div>
      <p className="text-[13px] leading-6 text-[var(--gar-text-secondary)]">
        {children}
      </p>
    </section>
  );
}
