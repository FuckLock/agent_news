import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { migrate } from "@/db/migrate";
import { fredSeries } from "@/db/schema";
import { setSetting } from "@/server/repositories/settings-repository";
import { upsertSource, upsertSourceBudget } from "@/server/repositories/source-repository";

const defaultSources = [
  ["gdelt", "GDELT DOC 2.0", 360, 5000],
  ["rss", "RSS Feeds", 180, 2000],
  ["manual", "Manual Links", 0, 0],
  ["youtube", "YouTube Metadata", 720, 1000],
  ["sec_edgar", "SEC EDGAR", 720, 800],
  ["fred", "FRED Macro Series", 1440, 200],
] as const;

const defaultFredSeries = [
  ["利率", "FEDFUNDS", "Federal Funds Effective Rate", "观察政策利率周期。"],
  ["利率", "DGS10", "10-Year Treasury Constant Maturity", "观察长端利率变化。"],
  ["利率", "DGS2", "2-Year Treasury Constant Maturity", "观察短端利率和收益率曲线。"],
  ["通胀", "CPIAUCSL", "CPI All Items", "观察总体通胀。"],
  ["通胀", "CPILFESL", "Core CPI", "观察核心通胀。"],
  ["通胀", "PCEPI", "PCE Price Index", "观察 PCE 通胀。"],
  ["通胀", "PCEPILFE", "Core PCE Price Index", "观察核心 PCE 通胀。"],
  ["就业", "PAYEMS", "All Employees, Total Nonfarm", "观察非农就业。"],
  ["就业", "UNRATE", "Unemployment Rate", "观察失业率。"],
  ["就业", "ICSA", "Initial Claims", "观察初请失业金。"],
  ["增长", "GDPC1", "Real Gross Domestic Product", "观察实际 GDP。"],
  ["增长", "INDPRO", "Industrial Production: Total Index", "观察工业生产。"],
  ["增长", "RSAFS", "Advance Retail Sales", "观察零售销售。"],
  ["能源", "DCOILWTICO", "WTI Cushing Crude Oil Price", "观察能源冲击。"],
  ["金融条件", "DTWEXBGS", "Nominal Broad U.S. Dollar Index", "观察美元指数代理。"],
  ["金融条件", "NFCI", "Chicago Fed National Financial Conditions Index", "观察金融条件代理。"],
] as const;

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
