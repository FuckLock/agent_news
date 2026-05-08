import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db/client";
import { evidence } from "@/db/schema";
import type { NormalizedRawItem } from "@/server/pipeline/normalize-raw-item";

export async function ensureEvidenceForRawItem(input: {
  eventClusterId: string;
  item: NormalizedRawItem;
}) {
  const existing = await db.query.evidence.findFirst({
    where: and(
      eq(evidence.eventClusterId, input.eventClusterId),
      eq(evidence.title, input.item.title),
      eq(evidence.sourceType, input.item.sourceType),
    ),
  });

  if (existing) {
    return existing.id;
  }

  const id = randomUUID();
  await db.insert(evidence).values({
    id,
    eventClusterId: input.eventClusterId,
    evidenceType: input.item.evidenceType,
    sourceType: input.item.sourceType,
    title: input.item.title,
    url: input.item.canonicalUrl ?? input.item.url,
    capturedAt: input.item.capturedAt,
    gapStatus: "present",
  });

  return id;
}

export async function listEvidenceForCluster(eventClusterId: string) {
  return db.query.evidence.findMany({
    where: eq(evidence.eventClusterId, eventClusterId),
  });
}
