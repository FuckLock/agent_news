import {
  BarChart3,
  GraduationCap,
  Home,
  Inbox,
  Library,
  Radar,
  Settings,
  SquareCheckBig,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavKey =
  | "briefing"
  | "feed"
  | "hypotheses"
  | "validationTasks"
  | "notes"
  | "watchlist"
  | "scanTasks"
  | "settings";

type NavItem = {
  key: NavKey;
  label: string;
  icon: LucideIcon;
  href: string;
};

const navItems: NavItem[] = [
  { key: "briefing", label: "今日机会", icon: Home, href: "/" },
  { key: "feed", label: "机会流", icon: Inbox, href: "/opportunities" },
  { key: "hypotheses", label: "假设库", icon: Library, href: "/hypotheses" },
  { key: "validationTasks", label: "验证任务", icon: SquareCheckBig, href: "/validation-tasks" },
  { key: "notes", label: "学习笔记", icon: GraduationCap, href: "/learning" },
  { key: "watchlist", label: "关注列表", icon: BarChart3, href: "/watchlist" },
  { key: "scanTasks", label: "扫描任务", icon: Radar, href: "/scan-tasks" },
  { key: "settings", label: "数据源设置", icon: Settings, href: "/settings" },
];

type SidebarProps = {
  active?: NavKey;
  coverageGapText?: string;
  sourceStatusText?: string;
};

export function Sidebar({
  active = "briefing",
  coverageGapText = "覆盖缺口：价格证据",
  sourceStatusText = "5 个正常 · 1 个降级",
}: SidebarProps) {
  return (
    <aside className="flex w-full flex-col gap-[18px] border-b border-[var(--gar-border)] bg-[var(--gar-sidebar)] p-5 lg:min-h-screen lg:w-[248px] lg:border-b-0 lg:border-r">
      <div className="flex h-11 items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-[6px] bg-[var(--gar-brand)] text-sm font-bold text-white">
          GA
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Global Alpha Radar</p>
          <p className="truncate text-[11px] text-[var(--gar-text-secondary)]">
            研究工作台
          </p>
        </div>
      </div>

      <nav aria-label="主导航" className="grid gap-1">
        {navItems.map((item) => {
          const isActive = active === item.key;

          return (
          <a
            aria-current={isActive ? "page" : undefined}
            className={[
              "flex h-[38px] items-center gap-2.5 rounded-[6px] px-3 text-[13px] font-semibold",
              isActive
                ? "bg-[var(--gar-surface)] text-[var(--gar-text-primary)]"
                : "text-[var(--gar-text-secondary)] hover:bg-[var(--gar-surface-alt)]",
            ].join(" ")}
            href={item.href}
            key={item.label}
          >
            <item.icon aria-hidden="true" className="size-4" />
            <span>{item.label}</span>
          </a>
          );
        })}
      </nav>

      <div className="hidden flex-1 lg:block" />

      <section className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-3">
        <h2 className="text-xs font-semibold">数据源状态</h2>
        <p className="mt-2 whitespace-pre-line text-[11px] leading-5 text-[var(--gar-text-secondary)]">
          {sourceStatusText}
          {"\n"}
          {coverageGapText}
        </p>
      </section>
    </aside>
  );
}
