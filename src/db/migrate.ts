import { getDatabasePath, getSqliteClient } from "@/db/client";
import { migrateOpportunitySchema } from "@/db/migrations/v151-opportunity-schema";
import { ensureReferenceData } from "@/db/reference-data";

const INITIAL_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS app_settings (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value_json TEXT NOT NULL,
  value_type TEXT NOT NULL DEFAULT 'json',
  encrypted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  connector_type TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unconfigured',
  refresh_frequency_minutes INTEGER NOT NULL DEFAULT 360,
  keywords_json TEXT NOT NULL DEFAULT '[]',
  regions_json TEXT NOT NULL DEFAULT '[]',
  languages_json TEXT NOT NULL DEFAULT '[]',
  industries_json TEXT NOT NULL DEFAULT '[]',
  asset_classes_json TEXT NOT NULL DEFAULT '[]',
  config_json TEXT NOT NULL DEFAULT '{}',
  last_success_at TEXT,
  last_failure_at TEXT,
  last_failure_reason TEXT,
  degraded_reason TEXT,
  connector_version TEXT NOT NULL DEFAULT 'v1',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS source_credentials (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  credential_kind TEXT NOT NULL,
  encrypted_value TEXT NOT NULL,
  masked_value TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS source_budgets (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL UNIQUE REFERENCES sources(id) ON DELETE CASCADE,
  daily_limit INTEGER NOT NULL DEFAULT 0,
  remaining_today INTEGER NOT NULL DEFAULT 0,
  minimum_refresh_interval_minutes INTEGER NOT NULL DEFAULT 60,
  reset_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS source_runs (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  items_found INTEGER NOT NULL DEFAULT 0,
  items_written INTEGER NOT NULL DEFAULT 0,
  failure_reason TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  connector_version TEXT NOT NULL DEFAULT 'v1',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS job_runs (
  id TEXT PRIMARY KEY,
  trigger TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  source_ids_json TEXT NOT NULL DEFAULT '[]',
  started_at TEXT,
  finished_at TEXT,
  items_found INTEGER NOT NULL DEFAULT 0,
  items_written INTEGER NOT NULL DEFAULT 0,
  failure_reason TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fred_series (
  id TEXT PRIMARY KEY,
  series_id TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  purpose TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS entities (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  name TEXT NOT NULL,
  canonical_symbol TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS watch_targets (
  id TEXT PRIMARY KEY,
  entity_id TEXT REFERENCES entities(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL,
  label TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 3,
  reason TEXT,
  default_filters_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS raw_items (
  id TEXT PRIMARY KEY,
  source_id TEXT REFERENCES sources(id) ON DELETE SET NULL,
  source_run_id TEXT REFERENCES source_runs(id) ON DELETE SET NULL,
  source_type TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT,
  summary TEXT,
  published_at TEXT,
  captured_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  language TEXT,
  region TEXT,
  media_type TEXT NOT NULL DEFAULT 'article',
  raw_metadata_json TEXT NOT NULL DEFAULT '{}',
  content_hash TEXT,
  manual_status TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS event_clusters (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  priority_score INTEGER NOT NULL DEFAULT 0,
  novelty_score REAL NOT NULL DEFAULT 0,
  source_credibility_score REAL NOT NULL DEFAULT 0,
  evidence_completeness_score REAL NOT NULL DEFAULT 0,
  asset_relevance_score REAL NOT NULL DEFAULT 0,
  conversion_score REAL NOT NULL DEFAULT 0,
  user_match_score REAL NOT NULL DEFAULT 0,
  cycle TEXT NOT NULL DEFAULT 'now',
  risk_level TEXT NOT NULL DEFAULT 'medium',
  coverage_gap_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS event_cluster_items (
  id TEXT PRIMARY KEY,
  event_cluster_id TEXT NOT NULL REFERENCES event_clusters(id) ON DELETE CASCADE,
  raw_item_id TEXT NOT NULL REFERENCES raw_items(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS insight_cards (
  id TEXT PRIMARY KEY,
  event_cluster_id TEXT REFERENCES event_clusters(id) ON DELETE SET NULL,
  manual_raw_item_id TEXT REFERENCES raw_items(id) ON DELETE SET NULL,
  facts_json TEXT NOT NULL DEFAULT '[]',
  inferences_json TEXT NOT NULL DEFAULT '[]',
  hypotheses_json TEXT NOT NULL DEFAULT '[]',
  risks_json TEXT NOT NULL DEFAULT '[]',
  confidence TEXT NOT NULL DEFAULT 'medium',
  research_questions_json TEXT NOT NULL DEFAULT '[]',
  source_links_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hypotheses (
  id TEXT PRIMARY KEY,
  insight_card_id TEXT REFERENCES insight_cards(id) ON DELETE SET NULL,
  thesis TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'observing',
  related_assets_json TEXT NOT NULL DEFAULT '[]',
  triggers_json TEXT NOT NULL DEFAULT '[]',
  risks_json TEXT NOT NULL DEFAULT '[]',
  review_at TEXT,
  last_evidence_change_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  event_cluster_id TEXT REFERENCES event_clusters(id),
  insight_card_id TEXT REFERENCES insight_cards(id),
  hypothesis_id TEXT REFERENCES hypotheses(id),
  evidence_type TEXT NOT NULL,
  source_type TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT,
  captured_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  gap_status TEXT NOT NULL DEFAULT 'present',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS validation_metrics (
  id TEXT PRIMARY KEY,
  hypothesis_id TEXT NOT NULL REFERENCES hypotheses(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  metric_type TEXT NOT NULL,
  target_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS review_logs (
  id TEXT PRIMARY KEY,
  hypothesis_id TEXT NOT NULL REFERENCES hypotheses(id) ON DELETE CASCADE,
  previous_status TEXT,
  next_status TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  hypothesis_id TEXT REFERENCES hypotheses(id) ON DELETE CASCADE,
  event_cluster_id TEXT REFERENCES event_clusters(id) ON DELETE SET NULL,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS learning_notes (
  id TEXT PRIMARY KEY,
  term TEXT NOT NULL,
  title TEXT NOT NULL,
  explanation TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'manual',
  event_cluster_id TEXT REFERENCES event_clusters(id) ON DELETE SET NULL,
  insight_card_id TEXT REFERENCES insight_cards(id) ON DELETE SET NULL,
  hypothesis_id TEXT REFERENCES hypotheses(id) ON DELETE SET NULL,
  risk_tips_json TEXT NOT NULL DEFAULT '[]',
  examples_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS export_jobs (id TEXT PRIMARY KEY, export_type TEXT NOT NULL, format TEXT NOT NULL, item_count INTEGER NOT NULL DEFAULT 0, safe INTEGER NOT NULL DEFAULT 1, issues_json TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);

CREATE UNIQUE INDEX IF NOT EXISTS source_credentials_source_kind_idx
  ON source_credentials(source_id, credential_kind);
CREATE INDEX IF NOT EXISTS sources_status_idx ON sources(status);
CREATE INDEX IF NOT EXISTS source_runs_source_started_idx
  ON source_runs(source_id, started_at);
CREATE INDEX IF NOT EXISTS job_runs_started_idx ON job_runs(started_at);
CREATE INDEX IF NOT EXISTS raw_items_source_type_idx ON raw_items(source_type);
`;

function ensureColumn(tableName: string, columnName: string, alterSql: string) {
  const sqlite = getSqliteClient();
  const columns = sqlite.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{
    name: string;
  }>;

  if (!columns.some((column) => column.name === columnName)) {
    sqlite.exec(alterSql);
  }
}

export function migrate() {
  const sqlite = getSqliteClient();
  sqlite.exec(INITIAL_SCHEMA_SQL);
  ensureColumn("sources", "config_json", "ALTER TABLE sources ADD COLUMN config_json TEXT NOT NULL DEFAULT '{}'");
  ensureColumn("insight_cards", "summary_zh", "ALTER TABLE insight_cards ADD COLUMN summary_zh TEXT NOT NULL DEFAULT ''");
  ensureColumn("insight_cards", "cycle", "ALTER TABLE insight_cards ADD COLUMN cycle TEXT NOT NULL DEFAULT 'now'");
  ensureColumn("insight_cards", "cycle_rationale", "ALTER TABLE insight_cards ADD COLUMN cycle_rationale TEXT NOT NULL DEFAULT ''");
  ensureColumn("insight_cards", "evidence_gap_json", "ALTER TABLE insight_cards ADD COLUMN evidence_gap_json TEXT NOT NULL DEFAULT '{}'");
  ensureColumn("insight_cards", "generation_status", "ALTER TABLE insight_cards ADD COLUMN generation_status TEXT NOT NULL DEFAULT 'generated'");
  ensureColumn("insight_cards", "model", "ALTER TABLE insight_cards ADD COLUMN model TEXT");
  migrateOpportunitySchema();
  ensureReferenceData(sqlite);
  return getDatabasePath();
}

if (process.argv[1]?.endsWith("migrate.ts")) {
  const databasePath = migrate();
  console.log(`Migrated SQLite database: ${databasePath}`);
}
