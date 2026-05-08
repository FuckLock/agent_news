import { db } from "@/db/client";
import { migrate } from "@/db/migrate";
import { exportJobs } from "@/db/schema";
import { listFredSeries } from "@/server/repositories/source-repository";
import { listSourceSettings } from "@/server/repositories/source-settings-repository";

function apiConfigured() {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export async function getSystemHealth() {
  const databasePath = migrate();
  const [sources, fred, exports] = await Promise.all([
    listSourceSettings(),
    listFredSeries(),
    db.select().from(exportJobs),
  ]);
  const configuredCredentials = sources.filter((source) => source.credential?.configured);
  const maskedCredentials = configuredCredentials.filter((source) =>
    Boolean(source.credential?.maskedValue) && !source.credential?.maskedValue?.includes("sk-"),
  );
  const enabled = sources.filter((source) => source.enabled);
  const exhaustedBudgets = enabled.filter((source) => source.budget.dailyLimit > 0 && source.budget.remainingToday <= 0);

  return {
    generatedAt: new Date().toISOString(),
    database: {
      ready: true,
      file: databasePath.split(/[\\/]/).pop() ?? "sqlite",
    },
    connectors: {
      total: sources.length,
      enabled: enabled.length,
      normal: enabled.filter((source) => source.status === "normal").length,
      degraded: enabled.filter((source) => source.status !== "normal").length,
      configuredCredentials: configuredCredentials.length,
      maskedCredentials: maskedCredentials.length,
    },
    budgets: {
      dailyLimit: sources.reduce((sum, source) => sum + source.budget.dailyLimit, 0),
      remainingToday: sources.reduce((sum, source) => sum + source.budget.remainingToday, 0),
      exhausted: exhaustedBudgets.map((source) => source.name),
    },
    ai: {
      configured: apiConfigured(),
      provider: "openai",
    },
    fred: {
      enabledSeries: fred.filter((series) => series.enabled).length,
      totalSeries: fred.length,
    },
    exports: {
      total: exports.length,
      lastSafe: exports[exports.length - 1]?.safe ?? null,
    },
  };
}
