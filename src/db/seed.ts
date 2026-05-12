import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { migrate } from "@/db/migrate";
import { defaultFredSeries, defaultSources } from "@/db/reference-data";
import { fredSeries } from "@/db/schema";
import { setSetting } from "@/server/repositories/settings-repository";
import { upsertSource, upsertSourceBudget } from "@/server/repositories/source-repository";

export async function seed() {
  migrate();

  await setSetting("default_refresh_frequency_minutes", 360);
  await setSetting("risk_disclaimer_enabled", true);
  await setSetting("export_formats", ["markdown", "csv"]);

  for (const [connectorType, name, refreshFrequencyMinutes, dailyLimit] of defaultSources) {
    const source = await upsertSource({
      connectorType,
      name,
      enabled: connectorType === "manual",
      status: connectorType === "manual" ? "normal" : "unconfigured",
      refreshFrequencyMinutes,
    });

    if (!source) {
      throw new Error(`Failed to seed source: ${connectorType}`);
    }

    await upsertSourceBudget({
      sourceId: source.id,
      dailyLimit,
      remainingToday: dailyLimit,
      minimumRefreshIntervalMinutes: refreshFrequencyMinutes || 0,
    });
  }

  for (const [category, seriesId, name, purpose] of defaultFredSeries) {
    await db
      .insert(fredSeries)
      .values({
        id: randomUUID(),
        category,
        seriesId,
        name,
        purpose,
        enabled: true,
      })
      .onConflictDoUpdate({
        target: fredSeries.seriesId,
        set: {
          category,
          name,
          purpose,
          enabled: true,
          updatedAt: sql`CURRENT_TIMESTAMP`,
        },
      });
  }
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seed()
    .then(() => {
      console.log("Seeded default sources, budgets, settings, and FRED series.");
    })
    .catch((error: unknown) => {
      console.error(error);
      process.exit(1);
    });
}
