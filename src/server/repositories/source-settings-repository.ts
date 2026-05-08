import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { sourceBudgets, sourceCredentials, sourceRuns, sources } from "@/db/schema";
import {
  connectorTypes,
  credentialRequirements,
  emptySourceConfig,
  isConnectorStatus,
  isConnectorType,
  type ConnectorStatus,
  type CredentialKind,
  type SourceConfig,
  type SourceSettings,
} from "@/lib/source-types";
import {
  upsertSourceBudget,
  upsertSourceCredential,
} from "@/server/repositories/source-repository";

type SourceRow = typeof sources.$inferSelect;
type BudgetRow = typeof sourceBudgets.$inferSelect;
type CredentialRow = typeof sourceCredentials.$inferSelect;
type RunRow = typeof sourceRuns.$inferSelect;

export type SaveSourceSettingsInput = {
  sourceId: string;
  enabled: boolean;
  refreshFrequencyMinutes: number;
  config: SourceConfig;
  dailyLimit: number;
  minimumRefreshIntervalMinutes: number;
  credential?: {
    credentialKind: CredentialKind;
    plaintext?: string;
  };
};

function parseStringArray(value: string | undefined | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function parseConfigJson(value: string | undefined | null) {
  if (!value) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function configFromSource(source: SourceRow): SourceConfig {
  const config = parseConfigJson(source.configJson);
  const rssUrls = Array.isArray(config.rssUrls)
    ? config.rssUrls.filter((item): item is string => typeof item === "string")
    : [];

  return {
    ...emptySourceConfig,
    rssUrls,
    keywords: parseStringArray(source.keywordsJson),
    regions: parseStringArray(source.regionsJson),
    languages: parseStringArray(source.languagesJson),
    industries: parseStringArray(source.industriesJson),
    assetClasses: parseStringArray(source.assetClassesJson),
  };
}

function normalizeStatus(status: string): ConnectorStatus {
  return isConnectorStatus(status) ? status : "unconfigured";
}

function toSettings(
  source: SourceRow,
  budget?: BudgetRow,
  credentials: CredentialRow[] = [],
  failureCount = 0,
): SourceSettings | undefined {
  if (!isConnectorType(source.connectorType)) {
    return undefined;
  }

  const requirement = credentialRequirements[source.connectorType];
  const credential = requirement
    ? credentials.find((item) => item.credentialKind === requirement.credentialKind)
    : undefined;

  return {
    id: source.id,
    connectorType: source.connectorType,
    name: source.name,
    enabled: source.enabled,
    status: normalizeStatus(source.status),
    refreshFrequencyMinutes: source.refreshFrequencyMinutes,
    config: configFromSource(source),
    budget: {
      dailyLimit: budget?.dailyLimit ?? 0,
      remainingToday: budget?.remainingToday ?? 0,
      minimumRefreshIntervalMinutes: budget?.minimumRefreshIntervalMinutes ?? 0,
      resetAt: budget?.resetAt,
    },
    credential: requirement
      ? {
          credentialKind: requirement.credentialKind,
          label: requirement.label,
          configured: Boolean(credential),
          maskedValue: credential?.maskedValue,
        }
      : undefined,
    failureCount,
    lastSuccessAt: source.lastSuccessAt,
    lastFailureAt: source.lastFailureAt,
    lastFailureReason: source.lastFailureReason,
    degradedReason: source.degradedReason,
  };
}

function countFailures(runs: RunRow[]) {
  return runs.filter((run) => run.status === "failed").length;
}

export async function listSourceSettings() {
  const [sourceRows, budgetRows, credentialRows, runRows] = await Promise.all([
    db.select().from(sources),
    db.select().from(sourceBudgets),
    db.select().from(sourceCredentials),
    db.select().from(sourceRuns),
  ]);

  const sourcesByType = new Map(sourceRows.map((source) => [source.connectorType, source]));
  const budgetsBySource = new Map(budgetRows.map((budget) => [budget.sourceId, budget]));
  const credentialsBySource = new Map<string, CredentialRow[]>();

  for (const credential of credentialRows) {
    const existing = credentialsBySource.get(credential.sourceId) ?? [];
    existing.push(credential);
    credentialsBySource.set(credential.sourceId, existing);
  }
  const failuresBySource = new Map<string, number>();
  for (const run of runRows) {
    if (run.status === "failed") {
      failuresBySource.set(run.sourceId, (failuresBySource.get(run.sourceId) ?? 0) + 1);
    }
  }

  return connectorTypes.flatMap((connectorType) => {
    const source = sourcesByType.get(connectorType);
    const settings = source
      ? toSettings(
          source,
          budgetsBySource.get(source.id),
          credentialsBySource.get(source.id),
          failuresBySource.get(source.id) ?? 0,
        )
      : undefined;

    return settings ? [settings] : [];
  });
}

export async function getSourceSettingsById(sourceId: string) {
  const source = await db.query.sources.findFirst({
    where: eq(sources.id, sourceId),
  });

  if (!source) {
    return undefined;
  }

  const [budget, credentials, runs] = await Promise.all([
    db.query.sourceBudgets.findFirst({
      where: eq(sourceBudgets.sourceId, source.id),
    }),
    db.query.sourceCredentials.findMany({
      where: eq(sourceCredentials.sourceId, source.id),
    }),
    db.query.sourceRuns.findMany({
      where: eq(sourceRuns.sourceId, source.id),
    }),
  ]);

  return toSettings(source, budget, credentials, countFailures(runs));
}

export async function saveSourceSettings(input: SaveSourceSettingsInput) {
  const existing = await getSourceSettingsById(input.sourceId);

  if (!existing) {
    throw new Error("Source not found.");
  }

  const missingRequiredCredential =
    Boolean(credentialRequirements[existing.connectorType]) &&
    !existing.credential?.configured &&
    !input.credential?.plaintext?.trim();
  const missingRssUrl = existing.connectorType === "rss" && input.config.rssUrls.length === 0;

  await db
    .update(sources)
    .set({
      enabled: input.enabled,
      status:
        !input.enabled || missingRequiredCredential || missingRssUrl
          ? "unconfigured"
          : existing.status,
      refreshFrequencyMinutes: input.refreshFrequencyMinutes,
      keywordsJson: JSON.stringify(input.config.keywords),
      regionsJson: JSON.stringify(input.config.regions),
      languagesJson: JSON.stringify(input.config.languages),
      industriesJson: JSON.stringify(input.config.industries),
      assetClassesJson: JSON.stringify(input.config.assetClasses),
      configJson: JSON.stringify({ rssUrls: input.config.rssUrls }),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(sources.id, input.sourceId));

  const currentBudget = await db.query.sourceBudgets.findFirst({
    where: eq(sourceBudgets.sourceId, input.sourceId),
  });

  await upsertSourceBudget({
    sourceId: input.sourceId,
    dailyLimit: input.dailyLimit,
    remainingToday: currentBudget
      ? Math.min(currentBudget.remainingToday, input.dailyLimit)
      : input.dailyLimit,
    minimumRefreshIntervalMinutes: input.minimumRefreshIntervalMinutes,
  });

  if (input.credential?.plaintext?.trim()) {
    await upsertSourceCredential({
      sourceId: input.sourceId,
      credentialKind: input.credential.credentialKind,
      plaintext: input.credential.plaintext.trim(),
    });
  }

  const updated = await getSourceSettingsById(input.sourceId);
  if (!updated) {
    throw new Error("Source not found after save.");
  }

  return updated;
}

export async function updateSourceStatus(input: {
  sourceId: string;
  status: ConnectorStatus;
  failureReason?: string;
}) {
  const now = new Date().toISOString();

  if (input.status === "normal") {
    await db.update(sources).set({
      status: input.status,
      lastSuccessAt: now,
      lastFailureReason: null,
      degradedReason: null,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    }).where(eq(sources.id, input.sourceId));
  } else if (input.status === "degraded") {
    await db.update(sources).set({
      status: input.status,
      degradedReason: input.failureReason,
      lastFailureReason: null,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    }).where(eq(sources.id, input.sourceId));
  } else {
    await db.update(sources).set({
      status: input.status,
      lastFailureAt: now,
      lastFailureReason: input.failureReason,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    }).where(eq(sources.id, input.sourceId));
  }

  const updated = await getSourceSettingsById(input.sourceId);
  if (!updated) {
    throw new Error("Source not found after status update.");
  }

  return updated;
}
