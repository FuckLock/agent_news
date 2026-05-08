"use client";

import { Activity, PlugZap } from "lucide-react";
import { useMemo, useState } from "react";
import { ConnectorCard } from "@/components/settings/connector-card";
import { statusLabel, type SourceSettings } from "@/lib/source-types";

type SourceDraft = SourceSettings & {
  credentialValue: string;
  error?: string;
  notice?: string;
  saving?: boolean;
  testing?: boolean;
};

type SourceSettingsViewProps = {
  initialSources: SourceSettings[];
};

function toDraft(source: SourceSettings): SourceDraft {
  return {
    ...source,
    credentialValue: "",
    error: undefined,
    notice: undefined,
    saving: false,
    testing: false,
  };
}

function formatDate(value?: string | null) {
  if (!value) {
    return "暂无";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

async function readJson(response: Response) {
  const payload: unknown = await response.json();
  return payload as {
    error?: string;
    result?: { message: string; ok: boolean };
    source?: SourceSettings;
  };
}

export function SourceSettingsView({ initialSources }: SourceSettingsViewProps) {
  const [sources, setSources] = useState<SourceDraft[]>(
    initialSources.map(toDraft),
  );
  const [testingAll, setTestingAll] = useState(false);

  const summary = useMemo(() => {
    const counts = sources.reduce<Record<string, number>>((acc, source) => {
      acc[source.status] = (acc[source.status] ?? 0) + 1;
      return acc;
    }, {});
    const totalBudget = sources.reduce((sum, source) => sum + source.budget.dailyLimit, 0);
    const usedBudget = sources.reduce(
      (sum, source) =>
        sum + Math.max(0, source.budget.dailyLimit - source.budget.remainingToday),
      0,
    );
    const latestSuccess = sources
      .map((source) => source.lastSuccessAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1);

    return {
      counts,
      latestSuccess,
      usage: totalBudget > 0 ? Math.round((usedBudget / totalBudget) * 100) : 0,
    };
  }, [sources]);

  const updateSource = (source: SourceSettings) => {
    setSources((current) =>
      current.map((item) =>
        item.id === source.id
          ? { ...item, ...source, error: undefined, notice: undefined }
          : item,
      ),
    );
  };

  const patchDraft = (sourceId: string, patch: Partial<SourceDraft>) => {
    setSources((current) =>
      current.map((source) => (source.id === sourceId ? { ...source, ...patch } : source)),
    );
  };

  const saveSource = async (sourceId: string) => {
    const source = sources.find((item) => item.id === sourceId);
    if (!source) {
      return;
    }

    patchDraft(sourceId, { saving: true, error: undefined, notice: undefined });

    try {
      const response = await fetch("/api/sources", {
        body: JSON.stringify({
          sourceId: source.id,
          enabled: source.enabled,
          refreshFrequencyMinutes: source.refreshFrequencyMinutes,
          dailyLimit: source.budget.dailyLimit,
          minimumRefreshIntervalMinutes: source.budget.minimumRefreshIntervalMinutes,
          config: source.config,
          credential:
            source.credential && source.credentialValue.trim()
              ? {
                  credentialKind: source.credential.credentialKind,
                  plaintext: source.credentialValue.trim(),
                }
              : undefined,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await readJson(response);

      if (!response.ok || !payload.source) {
        throw new Error(payload.error ?? "保存失败。");
      }

      const savedSource = payload.source;
      setSources((current) =>
        current.map((item) =>
          item.id === sourceId
            ? { ...toDraft(savedSource), notice: "配置已保存。" }
            : item,
        ),
      );
    } catch (error: unknown) {
      patchDraft(sourceId, {
        error: error instanceof Error ? error.message : "保存失败。",
      });
    } finally {
      patchDraft(sourceId, { saving: false });
    }
  };

  const testSource = async (sourceId: string) => {
    patchDraft(sourceId, { testing: true, error: undefined, notice: undefined });

    try {
      const response = await fetch(`/api/sources/${sourceId}/test`, { method: "POST" });
      const payload = await readJson(response);

      if (payload.source) {
        const testedSource = payload.source;
        setSources((current) =>
          current.map((item) =>
            item.id === sourceId
              ? {
                  ...toDraft(testedSource),
                  error: response.ok ? undefined : (payload.result?.message ?? payload.error),
                  notice: response.ok ? (payload.result?.message ?? "测试通过。") : undefined,
                }
              : item,
          ),
        );
      }

      if (!response.ok && !payload.source) {
        throw new Error(payload.error ?? payload.result?.message ?? "测试失败。");
      }
    } catch (error: unknown) {
      patchDraft(sourceId, {
        error: error instanceof Error ? error.message : "测试失败。",
      });
    } finally {
      patchDraft(sourceId, { testing: false });
    }
  };

  const testAll = async () => {
    setTestingAll(true);
    for (const source of sources.filter((item) => item.enabled)) {
      await testSource(source.id);
    }
    setTestingAll(false);
  };

  return (
    <section className="flex min-h-screen flex-1 flex-col gap-4 bg-[var(--gar-bg)] p-4 lg:p-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[26px] font-bold tracking-normal">数据源设置</h1>
          <p className="mt-1 text-sm text-[var(--gar-text-secondary)]">
            配置 V1 连接器、凭证、刷新频率和采集预算；密钥不在前端明文展示。
          </p>
        </div>
        <button
          className="inline-flex h-10 w-fit items-center gap-2 rounded-[6px] bg-[var(--gar-brand)] px-3.5 text-[13px] font-bold text-white disabled:opacity-60"
          disabled={testingAll}
          onClick={testAll}
          title="测试全部连接"
          type="button"
        >
          <PlugZap aria-hidden="true" className="size-4" />
          {testingAll ? "测试中" : "测试全部连接"}
        </button>
      </header>

      <div className="flex min-h-[72px] items-center gap-4 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-3.5">
        <Activity aria-hidden="true" className="size-6 shrink-0 text-[var(--gar-brand)]" />
        <p className="min-w-0 flex-1 text-sm font-semibold">
          {(summary.counts.normal ?? 0)} 个连接器正常 ·{" "}
          {(summary.counts.quota_insufficient ?? 0)} 个配额不足 · 最近成功采集：
          {formatDate(summary.latestSuccess)} · 今日预算已用 {summary.usage}%
        </p>
      </div>

      <div className="grid gap-2.5">
        {sources.map((source) => (
          <ConnectorCard
            credentialValue={source.credentialValue}
            error={source.error}
            key={source.id}
            notice={source.notice}
            onChange={updateSource}
            onCredentialChange={(value) => patchDraft(source.id, { credentialValue: value })}
            onSave={() => saveSource(source.id)}
            onTest={() => testSource(source.id)}
            saving={source.saving}
            source={source}
            testing={source.testing}
          />
        ))}
      </div>
      <p className="sr-only">{statusLabel.failed}</p>
    </section>
  );
}
