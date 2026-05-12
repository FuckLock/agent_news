"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  watchTargetTypeLabel,
  watchTargetTypes,
  type WatchTargetType,
  type WatchTargetView,
} from "@/lib/watch-types";

type WatchlistViewProps = {
  initialTargets: WatchTargetView[];
};

type FormState = {
  id?: string;
  targetType: WatchTargetType;
  label: string;
  priority: number;
  reason: string;
  keywordsText: string;
};

const emptyForm: FormState = {
  targetType: "keyword",
  label: "",
  priority: 3,
  reason: "",
  keywordsText: "",
};

function keywordsFrom(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function WatchlistView({ initialTargets }: WatchlistViewProps) {
  const [targets, setTargets] = useState(initialTargets);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [filter, setFilter] = useState<WatchTargetType | "all">("all");
  const [message, setMessage] = useState<string>();
  const [saving, setSaving] = useState(false);
  const visibleTargets = useMemo(
    () => filter === "all" ? targets : targets.filter((target) => target.targetType === filter),
    [filter, targets],
  );
  const totalMatches = targets.reduce((sum, target) => sum + target.matchCount, 0);

  const submit = async () => {
    if (!form.label.trim()) {
      setMessage("请填写关注对象名称。");
      return;
    }

    setSaving(true);
    setMessage(undefined);
    try {
      const response = await fetch("/api/watch-targets", {
        body: JSON.stringify({
          id: form.id,
          targetType: form.targetType,
          label: form.label,
          priority: form.priority,
          reason: form.reason || undefined,
          keywords: keywordsFrom(form.keywordsText),
        }),
        headers: { "Content-Type": "application/json" },
        method: form.id ? "PATCH" : "POST",
      });
      const payload = await response.json() as {
        error?: string;
        opportunityGeneration?: { candidatesCreated: number; candidatesUpdated: number };
        rescoredEvents?: number;
        targets?: WatchTargetView[];
      };
      if (!response.ok || !payload.targets) {
        throw new Error(payload.error ?? "关注对象保存失败。");
      }
      setTargets(payload.targets);
      setForm(emptyForm);
      const generated = payload.opportunityGeneration;
      setMessage(
        `已更新关注列表，重算 ${payload.rescoredEvents ?? 0} 个事件评分；机会候选新增 ${generated?.candidatesCreated ?? 0}、更新 ${generated?.candidatesUpdated ?? 0}。`,
      );
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "关注对象保存失败。");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setSaving(true);
    setMessage(undefined);
    try {
      const response = await fetch("/api/watch-targets", {
        body: JSON.stringify({ id }),
        headers: { "Content-Type": "application/json" },
        method: "DELETE",
      });
      const payload = await response.json() as {
        error?: string;
        opportunityGeneration?: { candidatesCreated: number; candidatesUpdated: number };
        targets?: WatchTargetView[];
      };
      if (!response.ok || !payload.targets) {
        throw new Error(payload.error ?? "关注对象删除失败。");
      }
      setTargets(payload.targets);
      const generated = payload.opportunityGeneration;
      setMessage(`已删除关注对象；机会候选新增 ${generated?.candidatesCreated ?? 0}、更新 ${generated?.candidatesUpdated ?? 0}。`);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "关注对象删除失败。");
    } finally {
      setSaving(false);
    }
  };

  const edit = (target: WatchTargetView) => {
    setForm({
      id: target.id,
      targetType: target.targetType,
      label: target.label,
      priority: target.priority,
      reason: target.reason ?? "",
      keywordsText: target.keywords.join(", "),
    });
  };

  return (
    <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="grid content-start gap-4">
        <div className="grid gap-3 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-[var(--gar-text-secondary)]">关注对象</p>
            <p className="mt-1 text-xl font-semibold">{targets.length}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--gar-text-secondary)]">近期匹配</p>
            <p className="mt-1 text-xl font-semibold">{totalMatches}</p>
          </div>
          <label className="grid gap-1 text-xs font-semibold text-[var(--gar-text-secondary)]">
            类型筛选
            <select
              className="h-10 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] text-[var(--gar-text-primary)]"
              onChange={(event) => setFilter(event.target.value as WatchTargetType | "all")}
              value={filter}
            >
              <option value="all">全部类型</option>
              {watchTargetTypes.map((type) => (
                <option key={type} value={type}>{watchTargetTypeLabel[type]}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3">
          {visibleTargets.map((target) => (
            <article className="rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4" key={target.id}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap gap-2">
                    <span className="rounded-[4px] bg-[var(--gar-brand-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--gar-brand)]">
                      {watchTargetTypeLabel[target.targetType]}
                    </span>
                    <span className="rounded-[4px] bg-[var(--gar-surface-alt)] px-2 py-1 text-[11px] font-semibold text-[var(--gar-text-muted)]">
                      优先级 {target.priority}
                    </span>
                    <span className="rounded-[4px] bg-[var(--gar-cyan-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--gar-cyan)]">
                      匹配 {target.matchCount}
                    </span>
                  </div>
                  <h2 className="truncate text-base font-semibold">{target.label}</h2>
                  <p className="mt-1 text-[13px] leading-5 text-[var(--gar-text-secondary)]">
                    {target.reason || "未填写关注原因。"}
                  </p>
                  {target.keywords.length > 0 ? (
                    <p className="mt-2 text-xs text-[var(--gar-text-muted)]">关键词：{target.keywords.join("、")}</p>
                  ) : null}
                  <p className="mt-2 text-xs text-[var(--gar-text-muted)]">
                    默认过滤：{target.keywords.length > 0 ? target.keywords.join(" / ") : watchTargetTypeLabel[target.targetType]}
                  </p>
                  {target.recentMatches.length > 0 ? (
                    <div className="mt-3 grid gap-1">
                      {target.recentMatches.map((match) => (
                        <a
                          className="truncate text-xs font-semibold text-[var(--gar-brand)]"
                          href={`/?eventId=${encodeURIComponent(match.id)}`}
                          key={match.id}
                        >
                          最近匹配 · {match.priorityScore} · {match.title}
                        </a>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button aria-label="编辑关注对象" className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[var(--gar-border)] bg-white" onClick={() => edit(target)} type="button">
                    <Pencil aria-hidden="true" className="size-4" />
                  </button>
                  <button aria-label="删除关注对象" className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[var(--gar-border)] bg-white" disabled={saving} onClick={() => remove(target.id)} type="button">
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <aside className="grid content-start gap-3 rounded-[8px] border border-[var(--gar-border)] bg-[var(--gar-surface)] p-4">
        <div className="flex items-center gap-2">
          <Plus aria-hidden="true" className="size-4 text-[var(--gar-brand)]" />
          <h2 className="text-[15px] font-semibold">{form.id ? "编辑关注对象" : "新增关注对象"}</h2>
        </div>
        <label className="grid gap-1 text-xs font-semibold">名称<input className="h-10 rounded-[6px] border border-[var(--gar-border)] px-3 text-[13px]" onChange={(event) => setForm({ ...form, label: event.target.value })} value={form.label} /></label>
        <label className="grid gap-1 text-xs font-semibold">类型<select className="h-10 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px]" onChange={(event) => setForm({ ...form, targetType: event.target.value as WatchTargetType })} value={form.targetType}>{watchTargetTypes.map((type) => <option key={type} value={type}>{watchTargetTypeLabel[type]}</option>)}</select></label>
        <label className="grid gap-1 text-xs font-semibold">优先级<select className="h-10 rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px]" onChange={(event) => setForm({ ...form, priority: Number(event.target.value) })} value={form.priority}>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        <label className="grid gap-1 text-xs font-semibold">关键词<input className="h-10 rounded-[6px] border border-[var(--gar-border)] px-3 text-[13px]" onChange={(event) => setForm({ ...form, keywordsText: event.target.value })} placeholder="oil, OPEC, energy" value={form.keywordsText} /></label>
        <label className="grid gap-1 text-xs font-semibold">关注原因<textarea className="min-h-24 rounded-[6px] border border-[var(--gar-border)] p-3 text-[13px]" onChange={(event) => setForm({ ...form, reason: event.target.value })} value={form.reason} /></label>
        <button className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[var(--gar-brand)] px-3 text-[13px] font-semibold text-white disabled:opacity-60" disabled={saving} onClick={submit} type="button">
          {saving ? "保存中" : form.id ? "保存修改" : "新增关注"}
        </button>
        {form.id ? <button className="text-xs font-semibold text-[var(--gar-brand)]" onClick={() => setForm(emptyForm)} type="button">取消编辑</button> : null}
        {message ? <p className="text-xs leading-5 text-[var(--gar-text-secondary)]">{message}</p> : null}
      </aside>
    </section>
  );
}
