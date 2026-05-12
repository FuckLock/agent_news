import { getSqliteClient } from "@/db/client";

const V151_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS scan_tasks (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, enabled INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'enabled', template_key TEXT NOT NULL DEFAULT 'custom',
  perspective TEXT NOT NULL DEFAULT 'global', keywords_json TEXT NOT NULL DEFAULT '[]',
  entity_ids_json TEXT NOT NULL DEFAULT '[]', regions_json TEXT NOT NULL DEFAULT '[]',
  languages_json TEXT NOT NULL DEFAULT '[]', industries_json TEXT NOT NULL DEFAULT '[]',
  asset_classes_json TEXT NOT NULL DEFAULT '[]', source_types_json TEXT NOT NULL DEFAULT '[]',
  connector_ids_json TEXT NOT NULL DEFAULT '[]', time_window TEXT NOT NULL DEFAULT 'week',
  opportunity_types_json TEXT NOT NULL DEFAULT '[]', sensitivity_rules_json TEXT NOT NULL DEFAULT '{}',
  exclusion_rules_json TEXT NOT NULL DEFAULT '{}', output_fields_json TEXT NOT NULL DEFAULT '[]',
  automation_flow_json TEXT NOT NULL DEFAULT '[]', refresh_frequency_minutes INTEGER NOT NULL DEFAULT 360,
  daily_budget INTEGER NOT NULL DEFAULT 0, last_run_at TEXT, next_run_at TEXT,
  coverage_gap_json TEXT NOT NULL DEFAULT '{}', last_failure_reason TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS opportunity_candidates (
  id TEXT PRIMARY KEY, event_cluster_id TEXT REFERENCES event_clusters(id) ON DELETE SET NULL,
  scan_task_id TEXT REFERENCES scan_tasks(id) ON DELETE SET NULL, title TEXT NOT NULL, summary TEXT,
  status TEXT NOT NULL DEFAULT 'new', priority_score INTEGER NOT NULL DEFAULT 0,
  sensitivity_score REAL NOT NULL DEFAULT 0, value_path_score REAL NOT NULL DEFAULT 0,
  evidence_strength_score REAL NOT NULL DEFAULT 0, attention_timing_score REAL NOT NULL DEFAULT 0,
  counter_evidence_risk_score REAL NOT NULL DEFAULT 0, sensitive_signals_json TEXT NOT NULL DEFAULT '[]',
  opportunity_types_json TEXT NOT NULL DEFAULT '[]', impact_objects_json TEXT NOT NULL DEFAULT '[]',
  value_path_json TEXT NOT NULL DEFAULT '{}', evidence_gap_json TEXT NOT NULL DEFAULT '{}',
  next_validation_actions_json TEXT NOT NULL DEFAULT '[]', counter_evidence_json TEXT NOT NULL DEFAULT '[]',
  source_trace_json TEXT NOT NULL DEFAULT '[]', scoring_reasons_json TEXT NOT NULL DEFAULT '[]',
  cycle TEXT NOT NULL DEFAULT 'now', risk_level TEXT NOT NULL DEFAULT 'medium',
  confidence TEXT NOT NULL DEFAULT 'medium', source_count INTEGER NOT NULL DEFAULT 0, impact_window TEXT,
  is_favorite INTEGER NOT NULL DEFAULT 0, ignored_at TEXT, converted_hypothesis_id TEXT REFERENCES hypotheses(id) ON DELETE SET NULL, converted_at TEXT,
  generated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS validation_tasks (
  id TEXT PRIMARY KEY, opportunity_candidate_id TEXT REFERENCES opportunity_candidates(id) ON DELETE SET NULL,
  insight_card_id TEXT REFERENCES insight_cards(id) ON DELETE SET NULL,
  hypothesis_id TEXT REFERENCES hypotheses(id) ON DELETE SET NULL,
  evidence_id TEXT REFERENCES evidence(id) ON DELETE SET NULL, title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', evidence_type TEXT NOT NULL,
  target_sources_json TEXT NOT NULL DEFAULT '[]', query_action TEXT NOT NULL,
  completion_criteria TEXT NOT NULL DEFAULT '', due_at TEXT, review_at TEXT, result_summary TEXT,
  result_evidence_json TEXT NOT NULL DEFAULT '[]', source_boundary TEXT NOT NULL DEFAULT 'v1Connected',
  created_from TEXT NOT NULL DEFAULT 'manual', priority INTEGER NOT NULL DEFAULT 3,
  metadata_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS embedding_vectors (
  id TEXT PRIMARY KEY, target_type TEXT NOT NULL, target_id TEXT NOT NULL,
  embedding_json TEXT NOT NULL, model TEXT NOT NULL, dimensions INTEGER NOT NULL,
  content_hash TEXT NOT NULL, metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS scan_tasks_enabled_status_idx ON scan_tasks(enabled, status);
CREATE INDEX IF NOT EXISTS opportunity_candidates_status_score_idx ON opportunity_candidates(status, priority_score);
CREATE INDEX IF NOT EXISTS opportunity_candidates_event_idx ON opportunity_candidates(event_cluster_id);
CREATE INDEX IF NOT EXISTS opportunity_candidates_scan_task_idx ON opportunity_candidates(scan_task_id);
CREATE INDEX IF NOT EXISTS validation_tasks_status_idx ON validation_tasks(status);
CREATE INDEX IF NOT EXISTS validation_tasks_opportunity_idx ON validation_tasks(opportunity_candidate_id);
CREATE INDEX IF NOT EXISTS validation_tasks_hypothesis_idx ON validation_tasks(hypothesis_id);
CREATE INDEX IF NOT EXISTS embedding_vectors_target_idx ON embedding_vectors(target_type, target_id);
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

export function migrateOpportunitySchema() {
  const sqlite = getSqliteClient();
  sqlite.exec(V151_SCHEMA_SQL);
  ensureColumn("insight_cards", "opportunity_candidate_id", "ALTER TABLE insight_cards ADD COLUMN opportunity_candidate_id TEXT");
  ensureColumn("insight_cards", "title", "ALTER TABLE insight_cards ADD COLUMN title TEXT");
  ensureColumn("insight_cards", "sensitive_signals_json", "ALTER TABLE insight_cards ADD COLUMN sensitive_signals_json TEXT NOT NULL DEFAULT '[]'");
  ensureColumn("insight_cards", "opportunity_types_json", "ALTER TABLE insight_cards ADD COLUMN opportunity_types_json TEXT NOT NULL DEFAULT '[]'");
  ensureColumn("insight_cards", "impact_objects_json", "ALTER TABLE insight_cards ADD COLUMN impact_objects_json TEXT NOT NULL DEFAULT '[]'");
  ensureColumn("insight_cards", "value_path_json", "ALTER TABLE insight_cards ADD COLUMN value_path_json TEXT NOT NULL DEFAULT '{}'");
  ensureColumn("insight_cards", "score_breakdown_json", "ALTER TABLE insight_cards ADD COLUMN score_breakdown_json TEXT NOT NULL DEFAULT '{}'");
  ensureColumn("insight_cards", "source_trace_json", "ALTER TABLE insight_cards ADD COLUMN source_trace_json TEXT NOT NULL DEFAULT '[]'");
  ensureColumn("insight_cards", "evidence_matrix_json", "ALTER TABLE insight_cards ADD COLUMN evidence_matrix_json TEXT NOT NULL DEFAULT '[]'");
  ensureColumn("insight_cards", "next_validation_actions_json", "ALTER TABLE insight_cards ADD COLUMN next_validation_actions_json TEXT NOT NULL DEFAULT '[]'");
  ensureColumn("insight_cards", "counter_evidence_json", "ALTER TABLE insight_cards ADD COLUMN counter_evidence_json TEXT NOT NULL DEFAULT '[]'");
  ensureColumn("insight_cards", "validation_task_drafts_json", "ALTER TABLE insight_cards ADD COLUMN validation_task_drafts_json TEXT NOT NULL DEFAULT '[]'");
  ensureColumn("learning_notes", "opportunity_candidate_id", "ALTER TABLE learning_notes ADD COLUMN opportunity_candidate_id TEXT");
  ensureColumn("learning_notes", "validation_task_id", "ALTER TABLE learning_notes ADD COLUMN validation_task_id TEXT");
}
