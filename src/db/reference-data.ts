import type Database from "better-sqlite3";

const defaultSettings = [
  ["default_refresh_frequency_minutes", "360", "number"],
  ["risk_disclaimer_enabled", "true", "boolean"],
  ["export_formats", "[\"markdown\",\"csv\"]", "json"],
] as const;

export const defaultSources = [
  ["gdelt", "GDELT DOC 2.0", 360, 5000],
  ["rss", "RSS Feeds", 180, 2000],
  ["manual", "Manual Links", 0, 0],
  ["youtube", "YouTube Metadata", 720, 1000],
  ["sec_edgar", "SEC EDGAR", 720, 800],
  ["fred", "FRED Macro Series", 1440, 200],
] as const;

export const defaultFredSeries = [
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

export function ensureReferenceData(sqlite: Database.Database) {
  const settingStatement = sqlite.prepare(`
    INSERT OR IGNORE INTO app_settings (id, key, value_json, value_type)
    VALUES (?, ?, ?, ?)
  `);
  for (const [key, valueJson, valueType] of defaultSettings) {
    settingStatement.run(`setting-${key}`, key, valueJson, valueType);
  }

  const sourceStatement = sqlite.prepare(`
    INSERT OR IGNORE INTO sources (
      id, connector_type, name, enabled, status, refresh_frequency_minutes
    )
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const budgetStatement = sqlite.prepare(`
    INSERT OR IGNORE INTO source_budgets (
      id, source_id, daily_limit, remaining_today, minimum_refresh_interval_minutes
    )
    SELECT ?, id, ?, ?, ? FROM sources WHERE connector_type = ?
  `);
  for (const [connectorType, name, refreshFrequencyMinutes, dailyLimit] of defaultSources) {
    sourceStatement.run(
      `source-${connectorType}`,
      connectorType,
      name,
      connectorType === "manual" ? 1 : 0,
      connectorType === "manual" ? "normal" : "unconfigured",
      refreshFrequencyMinutes,
    );
    budgetStatement.run(
      `budget-${connectorType}`,
      dailyLimit,
      dailyLimit,
      refreshFrequencyMinutes,
      connectorType,
    );
  }

  const fredStatement = sqlite.prepare(`
    INSERT OR IGNORE INTO fred_series (id, category, series_id, name, purpose, enabled)
    VALUES (?, ?, ?, ?, ?, 1)
  `);
  for (const [category, seriesId, name, purpose] of defaultFredSeries) {
    fredStatement.run(`fred-${seriesId}`, category, seriesId, name, purpose);
  }
}
