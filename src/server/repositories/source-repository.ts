import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  fredSeries,
  sourceBudgets,
  sourceCredentials,
  sourceRuns,
  sources,
} from "@/db/schema";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto/secret-store";

export type SourceInput = {
  connectorType: string;
  name: string;
  enabled?: boolean;
  status?: string;
  refreshFrequencyMinutes?: number;
};

export async function upsertSource(input: SourceInput) {
  await db
    .insert(sources)
    .values({
      id: randomUUID(),
      connectorType: input.connectorType,
      name: input.name,
      enabled: input.enabled ?? false,
      status: input.status ?? "unconfigured",
      refreshFrequencyMinutes: input.refreshFrequencyMinutes ?? 360,
    })
    .onConflictDoUpdate({
      target: sources.connectorType,
      set: {
        name: input.name,
        enabled: input.enabled ?? false,
        status: input.status ?? "unconfigured",
        refreshFrequencyMinutes: input.refreshFrequencyMinutes ?? 360,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    });

  return db.query.sources.findFirst({
    where: eq(sources.connectorType, input.connectorType),
  });
}

export async function listSources() {
  return db.select().from(sources).orderBy(asc(sources.connectorType));
}

export async function upsertSourceBudget(input: {
  sourceId: string;
  dailyLimit: number;
  remainingToday: number;
  minimumRefreshIntervalMinutes: number;
}) {
  await db
    .insert(sourceBudgets)
    .values({
      id: randomUUID(),
      sourceId: input.sourceId,
      dailyLimit: input.dailyLimit,
      remainingToday: input.remainingToday,
      minimumRefreshIntervalMinutes: input.minimumRefreshIntervalMinutes,
    })
    .onConflictDoUpdate({
      target: sourceBudgets.sourceId,
      set: {
        dailyLimit: input.dailyLimit,
        remainingToday: input.remainingToday,
        minimumRefreshIntervalMinutes: input.minimumRefreshIntervalMinutes,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    });
}

export async function upsertSourceCredential(input: {
  sourceId: string;
  credentialKind: string;
  plaintext: string;
}) {
  const encryptedValue = encryptSecret(input.plaintext);

  await db
    .insert(sourceCredentials)
    .values({
      id: randomUUID(),
      sourceId: input.sourceId,
      credentialKind: input.credentialKind,
      encryptedValue,
      maskedValue: maskSecret(input.plaintext),
    })
    .onConflictDoUpdate({
      target: [sourceCredentials.sourceId, sourceCredentials.credentialKind],
      set: {
        encryptedValue,
        maskedValue: maskSecret(input.plaintext),
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    });
}

export async function getSourceCredential(sourceId: string, credentialKind: string) {
  const credential = await db.query.sourceCredentials.findFirst({
    where: and(
      eq(sourceCredentials.sourceId, sourceId),
      eq(sourceCredentials.credentialKind, credentialKind),
    ),
  });

  if (!credential) {
    return undefined;
  }

  return {
    maskedValue: credential.maskedValue,
    plaintext: decryptSecret(credential.encryptedValue),
  };
}

export async function logSourceRun(input: {
  sourceId: string;
  status: "success" | "failed" | "degraded";
  startedAt: string;
  finishedAt?: string;
  itemsFound?: number;
  itemsWritten?: number;
  failureReason?: string;
  metadataJson?: string;
}) {
  const id = randomUUID();

  await db.insert(sourceRuns).values({
    id,
    sourceId: input.sourceId,
    status: input.status,
    startedAt: input.startedAt,
    finishedAt: input.finishedAt,
    itemsFound: input.itemsFound ?? 0,
    itemsWritten: input.itemsWritten ?? 0,
    failureReason: input.failureReason,
    metadataJson: input.metadataJson ?? "{}",
  });

  return id;
}

export async function listRecentSourceRuns(sourceId: string, limit = 10) {
  return db.query.sourceRuns.findMany({
    where: eq(sourceRuns.sourceId, sourceId),
    orderBy: desc(sourceRuns.startedAt),
    limit,
  });
}

export async function listFredSeries() {
  return db
    .select()
    .from(fredSeries)
    .orderBy(asc(fredSeries.category), asc(fredSeries.seriesId));
}
