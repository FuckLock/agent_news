"use client";

import { ChartLine, CircleCheck, CircleDashed, CircleX, FileText, Globe, Link2, Play, Rss, Save, TriangleAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { connectorDisplay, statusLabel, type ConnectorStatus, type ConnectorType, type SourceConfig, type SourceSettings } from "@/lib/source-types";
import { CredentialField } from "@/components/settings/credential-field";

type ConnectorCardProps = {
  credentialValue: string;
  error?: string;
  notice?: string;
  saving?: boolean;
  source: SourceSettings;
  testing?: boolean;
  onChange: (source: SourceSettings) => void;
  onCredentialChange: (value: string) => void;
  onSave: () => void;
  onTest: () => void;
};

const iconByType: Record<ConnectorType, LucideIcon> = {
  gdelt: Globe,
  rss: Rss,
  manual: Link2,
  youtube: Play,
  sec_edgar: FileText,
  fred: ChartLine,
};

const iconTone: Record<ConnectorType, string> = {
  gdelt: "bg-[var(--gar-success-soft)] text-[var(--gar-success)]",
  rss: "bg-[var(--gar-success-soft)] text-[var(--gar-success)]",
  manual: "bg-[var(--gar-neutral-soft)] text-[var(--gar-text-secondary)]",
  youtube: "bg-[var(--gar-warning-soft)] text-[var(--gar-warning)]",
  sec_edgar: "bg-[var(--gar-success-soft)] text-[var(--gar-success)]",
  fred: "bg-[var(--gar-brand-soft)] text-[var(--gar-brand)]",
};

const statusTone: Record<ConnectorStatus, string> = {
  normal: "bg-[var(--gar-success-soft)] text-[var(--gar-success)]",
  unconfigured: "bg-[var(--gar-surface-alt)] text-[var(--gar-text-muted)]",
  degraded: "bg-[var(--gar-warning-soft)] text-[var(--gar-warning)]",
  failed: "bg-[var(--gar-danger-soft)] text-[var(--gar-danger)]",
  quota_insufficient: "bg-[var(--gar-warning-soft)] text-[var(--gar-warning)]",
};

const statusIcon: Record<ConnectorStatus, LucideIcon> = {
  normal: CircleCheck,
  unconfigured: CircleDashed,
  degraded: TriangleAlert,
  failed: CircleX,
  quota_insufficient: TriangleAlert,
};

function formatMinutes(value: number) {
  if (value === 0) {
    return "手动";
  }

  if (value % 1_440 === 0) {
    return `${value / 1_440} 天`;
  }

  if (value % 60 === 0) {
    return `${value / 60} 小时`;
  }

  return `${value} 分钟`;
}

function splitList(value: string) {
  return value
    .split(/[\n,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function joinList(value: string[]) {
  return value.join("\n");
}

function inputNumber(onChange: (value: number) => void) {
  return (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(Math.max(0, Number(event.target.value) || 0));
  };
}

export function ConnectorCard({
  credentialValue,
  error,
  notice,
  onChange,
  onCredentialChange,
  onSave,
  onTest,
  saving,
  source,
  testing,
}: ConnectorCardProps) {
  const Icon = iconByType[source.connectorType];
  const StatusIcon = statusIcon[source.status];
  const display = connectorDisplay[source.connectorType];
  const used =
    source.budget.dailyLimit > 0
      ? Math.max(0, source.budget.dailyLimit - source.budget.remainingToday)
      : 0;

  const updateConfig = (patch: Partial<SourceConfig>) => {
    onChange({ ...source, config: { ...source.config, ...patch } });
  };

  return (
    <article
      className={[
        "rounded-[8px] border bg-[var(--gar-surface)] p-3.5",
        source.status === "quota_insufficient" || source.status === "degraded"
          ? "border-[var(--gar-warning)]"
          : "border-[var(--gar-border)]",
      ].join(" ")}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <div
          className={[
            "flex size-[42px] shrink-0 items-center justify-center rounded-[6px]",
            iconTone[source.connectorType],
          ].join(" ")}
        >
          <Icon aria-hidden="true" className="size-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-bold">{display.name}</h2>
            <span
              className={[
                "inline-flex h-7 items-center gap-1 rounded-[4px] px-2 text-[11px] font-bold",
                statusTone[source.status],
              ].join(" ")}
            >
              <StatusIcon aria-hidden="true" className="size-3.5" />
              {statusLabel[source.status]}
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--gar-text-secondary)]">
            {display.summary}
            {source.credential?.configured
              ? ` · ${source.credential.maskedValue}`
              : source.credential
                ? " · Key 未配置"
                : ""}
          </p>
          <p className="mt-1 text-xs text-[var(--gar-text-muted)]">
            刷新：{formatMinutes(source.refreshFrequencyMinutes)} · 今日预算：
            {source.budget.dailyLimit > 0
              ? `${used} / ${source.budget.dailyLimit}`
              : "不限制"}{" "}
            · 失败 {source.failureCount} 次 · {display.budgetHint}
          </p>
          {source.lastFailureReason || source.degradedReason ? (
            <p className="mt-1 text-xs font-semibold text-[var(--gar-warning)]">
              最近原因：{source.lastFailureReason ?? source.degradedReason}
            </p>
          ) : null}
        </div>

        <label className="inline-flex h-9 shrink-0 items-center gap-2 rounded-[6px] border border-[var(--gar-border)] px-3 text-xs font-semibold">
          <input
            checked={source.enabled}
            className="size-4 accent-[var(--gar-brand)]"
            onChange={(event) => onChange({ ...source, enabled: event.target.checked })}
            type="checkbox"
          />
          启用
        </label>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid gap-3 md:grid-cols-2">
          {source.connectorType === "rss" ? (
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--gar-text-secondary)] md:col-span-2">
              <span>RSS URL</span>
              <textarea
                className="min-h-[72px] resize-y rounded-[6px] border border-[var(--gar-border)] bg-[var(--gar-surface)] px-3 py-2 text-[13px] text-[var(--gar-text-primary)] outline-none focus:border-[var(--gar-brand)]"
                onChange={(event) => updateConfig({ rssUrls: splitList(event.target.value) })}
                placeholder="https://example.com/feed.xml"
                value={joinList(source.config.rssUrls)}
              />
            </label>
          ) : null}

          {[
            ["关键词", "keywords"],
            ["地区", "regions"],
            ["语言", "languages"],
            ["行业", "industries"],
            ["资产类别", "assetClasses"],
          ].map(([label, key]) => (
            <label
              className="grid gap-1.5 text-xs font-semibold text-[var(--gar-text-secondary)]"
              key={key}
            >
              <span>{label}</span>
              <textarea
                className="min-h-[60px] resize-y rounded-[6px] border border-[var(--gar-border)] bg-[var(--gar-surface)] px-3 py-2 text-[13px] text-[var(--gar-text-primary)] outline-none focus:border-[var(--gar-brand)]"
                onChange={(event) =>
                  updateConfig({ [key]: splitList(event.target.value) } as Partial<SourceConfig>)
                }
                value={joinList(source.config[key as keyof SourceConfig])}
              />
            </label>
          ))}
        </div>

        <div className="grid content-start gap-3">
          {source.credential ? (
            <CredentialField
              configured={source.credential.configured}
              label={source.credential.label}
              maskedValue={source.credential.maskedValue}
              onChange={onCredentialChange}
              value={credentialValue}
            />
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--gar-text-secondary)]">
              <span>刷新分钟</span>
              <input
                className="h-10 rounded-[6px] border border-[var(--gar-border)] px-3 text-[13px] outline-none focus:border-[var(--gar-brand)]"
                min={0}
                onChange={inputNumber((value) =>
                  onChange({ ...source, refreshFrequencyMinutes: value }),
                )}
                type="number"
                value={source.refreshFrequencyMinutes}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--gar-text-secondary)]">
              <span>最小间隔</span>
              <input
                className="h-10 rounded-[6px] border border-[var(--gar-border)] px-3 text-[13px] outline-none focus:border-[var(--gar-brand)]"
                min={0}
                onChange={inputNumber((value) =>
                  onChange({
                    ...source,
                    budget: { ...source.budget, minimumRefreshIntervalMinutes: value },
                  }),
                )}
                type="number"
                value={source.budget.minimumRefreshIntervalMinutes}
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--gar-text-secondary)]">
              <span>每日预算</span>
              <input
                className="h-10 rounded-[6px] border border-[var(--gar-border)] px-3 text-[13px] outline-none focus:border-[var(--gar-brand)]"
                min={0}
                onChange={inputNumber((value) =>
                  onChange({
                    ...source,
                    budget: { ...source.budget, dailyLimit: value },
                  }),
                )}
                type="number"
                value={source.budget.dailyLimit}
              />
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              className="inline-flex h-10 items-center gap-2 rounded-[6px] border border-[var(--gar-border)] px-3 text-[13px] font-semibold text-[var(--gar-text-primary)]"
              disabled={saving || testing}
              onClick={onSave}
              title="保存连接器配置"
              type="button"
            >
              <Save aria-hidden="true" className="size-4" />
              {saving ? "保存中" : "保存"}
            </button>
            <button
              className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-3 text-[13px] font-semibold text-white disabled:opacity-60"
              disabled={saving || testing}
              onClick={onTest}
              title="测试连接器"
              type="button"
            >
              <Play aria-hidden="true" className="size-4" />
              {testing ? "测试中" : "测试"}
            </button>
          </div>

          {notice ? <p className="text-xs font-semibold text-[var(--gar-success)]">{notice}</p> : null}
          {error ? <p className="text-xs font-semibold text-[var(--gar-danger)]">{error}</p> : null}
        </div>
      </div>
    </article>
  );
}
