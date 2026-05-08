import { createHash, randomUUID } from "node:crypto";
import { db } from "@/db/client";
import { rawItems } from "@/db/schema";
import type { CollectedRawItem } from "@/server/connectors/types";

function hashItem(item: CollectedRawItem) {
  return createHash("sha256")
    .update([item.sourceType, item.url ?? "", item.title, item.publishedAt ?? ""].join("|"))
    .digest("hex");
}

export async function insertRawItems(input: {
  sourceId: string;
  sourceRunId?: string;
  items: CollectedRawItem[];
}) {
  if (input.items.length === 0) {
    return 0;
  }

  await db.insert(rawItems).values(
    input.items.map((item) => ({
      id: item.id ?? randomUUID(),
      sourceId: input.sourceId,
      sourceRunId: input.sourceRunId,
      sourceType: item.sourceType,
      title: item.title,
      url: item.url,
      summary: item.summary,
      publishedAt: item.publishedAt,
      language: item.language,
      region: item.region,
      mediaType: item.mediaType,
      rawMetadataJson: JSON.stringify(item.rawMetadata ?? {}),
      contentHash: hashItem(item),
      manualStatus: item.manualStatus,
    })),
  );

  return input.items.length;
}
