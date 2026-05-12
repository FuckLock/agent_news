import { randomUUID } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { watchTargets } from "@/db/schema";
import {
  watchTargetTypes,
  type WatchTargetType,
  type WatchTargetView,
} from "@/lib/watch-types";
import type { NormalizedRawItem } from "@/server/pipeline/normalize-raw-item";

type WatchTargetRow = typeof watchTargets.$inferSelect;

function safeType(value: string): WatchTargetType {
  return watchTargetTypes.includes(value as WatchTargetType) ? value as WatchTargetType : "keyword";
}

function words(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1);
}

function parseKeywords(value: string) {
  const filters = parseFilters(value);
  return Array.isArray(filters.keywords)
    ? filters.keywords.filter((item): item is string => typeof item === "string")
    : [];
}

function toView(row: WatchTargetRow): WatchTargetView {
  return {
    id: row.id,
    targetType: safeType(row.targetType),
    label: row.label,
    priority: row.priority,
    reason: row.reason,
    keywords: parseKeywords(row.defaultFiltersJson),
    matchCount: 0,
    recentMatches: [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listWatchTargets() {
  const rows = await db.select().from(watchTargets).orderBy(asc(watchTargets.priority));
  return rows.map(toView);
}

function parseFilters(value: string) {
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function filterJson(keywords: string[]) {
  return JSON.stringify({ keywords });
}

export async function createWatchTarget(input: {
  keywords: string[];
  label: string;
  priority: number;
  reason?: string;
  targetType: WatchTargetType;
}) {
  const id = randomUUID();
  await db.insert(watchTargets).values({
    id,
    targetType: input.targetType,
    label: input.label,
    priority: input.priority,
    reason: input.reason,
    defaultFiltersJson: filterJson(input.keywords),
  });
  const row = await db.query.watchTargets.findFirst({ where: eq(watchTargets.id, id) });
  if (!row) {
    throw new Error("Watch target create failed.");
  }
  return toView(row);
}

export async function updateWatchTarget(input: {
  id: string;
  keywords: string[];
  label: string;
  priority: number;
  reason?: string;
  targetType: WatchTargetType;
}) {
  await db.update(watchTargets).set({
    targetType: input.targetType,
    label: input.label,
    priority: input.priority,
    reason: input.reason,
    defaultFiltersJson: filterJson(input.keywords),
    updatedAt: sql`CURRENT_TIMESTAMP`,
  }).where(eq(watchTargets.id, input.id));
  const row = await db.query.watchTargets.findFirst({ where: eq(watchTargets.id, input.id) });
  if (!row) {
    throw new Error("Watch target not found.");
  }
  return toView(row);
}

export async function deleteWatchTarget(id: string) {
  await db.delete(watchTargets).where(eq(watchTargets.id, id));
}

export async function calculateUserMatchScore(items: NormalizedRawItem[]) {
  const targets = await listWatchTargets();

  if (targets.length === 0) {
    return 0;
  }

  const terms = new Set(items.flatMap((item) => [...item.terms, ...item.entities.map((entity) => entity.toLowerCase())]));
  let score = 0;

  for (const target of targets) {
    const candidates = [
      target.label,
      target.targetType,
      ...target.keywords,
    ]
      .flatMap(words);

    if (candidates.some((candidate) => terms.has(candidate))) {
      score += Math.max(5, 25 - target.priority * 4);
    }
  }

  return Math.min(100, score);
}
