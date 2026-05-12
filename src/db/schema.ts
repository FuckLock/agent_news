import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
const id = () => text("id").primaryKey().$defaultFn(() => randomUUID());
const timestamps = { createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`), updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`) };
export const appSettings = sqliteTable("app_settings", {
  id: id(),
  key: text("key").notNull().unique(),
  valueJson: text("value_json").notNull(),
  valueType: text("value_type").notNull().default("json"),
  encrypted: integer("encrypted", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
});

export const sources = sqliteTable(
  "sources",
  {
    id: id(),
    connectorType: text("connector_type").notNull().unique(),
    name: text("name").notNull(),
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(false),
    status: text("status").notNull().default("unconfigured"),
    refreshFrequencyMinutes: integer("refresh_frequency_minutes").notNull().default(360),
    keywordsJson: text("keywords_json").notNull().default("[]"),
    regionsJson: text("regions_json").notNull().default("[]"),
    languagesJson: text("languages_json").notNull().default("[]"),
    industriesJson: text("industries_json").notNull().default("[]"),
    assetClassesJson: text("asset_classes_json").notNull().default("[]"),
    configJson: text("config_json").notNull().default("{}"),
    lastSuccessAt: text("last_success_at"),
    lastFailureAt: text("last_failure_at"),
    lastFailureReason: text("last_failure_reason"),
    degradedReason: text("degraded_reason"),
    connectorVersion: text("connector_version").notNull().default("v1"),
    ...timestamps,
  },
  (table) => [index("sources_status_idx").on(table.status)],
);

export const sourceCredentials = sqliteTable(
  "source_credentials",
  {
    id: id(),
    sourceId: text("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    credentialKind: text("credential_kind").notNull(),
    encryptedValue: text("encrypted_value").notNull(),
    maskedValue: text("masked_value").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("source_credentials_source_kind_idx").on(
      table.sourceId,
      table.credentialKind,
    ),
  ],
);

export const sourceBudgets = sqliteTable("source_budgets", {
  id: id(),
  sourceId: text("source_id")
    .notNull()
    .unique()
    .references(() => sources.id, { onDelete: "cascade" }),
  dailyLimit: integer("daily_limit").notNull().default(0),
  remainingToday: integer("remaining_today").notNull().default(0),
  minimumRefreshIntervalMinutes: integer("minimum_refresh_interval_minutes").notNull().default(60),
  resetAt: text("reset_at"),
  ...timestamps,
});

export const sourceRuns = sqliteTable(
  "source_runs",
  {
    id: id(),
    sourceId: text("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    startedAt: text("started_at").notNull(),
    finishedAt: text("finished_at"),
    itemsFound: integer("items_found").notNull().default(0),
    itemsWritten: integer("items_written").notNull().default(0),
    failureReason: text("failure_reason"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    connectorVersion: text("connector_version").notNull().default("v1"),
    ...timestamps,
  },
  (table) => [index("source_runs_source_started_idx").on(table.sourceId, table.startedAt)],
);

export const jobRuns = sqliteTable(
  "job_runs",
  {
    id: id(),
    trigger: text("trigger").notNull(),
    status: text("status").notNull().default("queued"),
    sourceIdsJson: text("source_ids_json").notNull().default("[]"),
    startedAt: text("started_at"),
    finishedAt: text("finished_at"),
    itemsFound: integer("items_found").notNull().default(0),
    itemsWritten: integer("items_written").notNull().default(0),
    failureReason: text("failure_reason"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    ...timestamps,
  },
  (table) => [index("job_runs_started_idx").on(table.startedAt)],
);

export const fredSeries = sqliteTable("fred_series", {
  id: id(),
  seriesId: text("series_id").notNull().unique(),
  category: text("category").notNull(),
  name: text("name").notNull(),
  purpose: text("purpose").notNull(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

export const entities = sqliteTable("entities", {
  id: id(),
  entityType: text("entity_type").notNull(),
  name: text("name").notNull(),
  canonicalSymbol: text("canonical_symbol"),
  metadataJson: text("metadata_json").notNull().default("{}"),
  ...timestamps,
});

export const watchTargets = sqliteTable("watch_targets", {
  id: id(),
  entityId: text("entity_id").references(() => entities.id, {
    onDelete: "set null",
  }),
  targetType: text("target_type").notNull(),
  label: text("label").notNull(),
  priority: integer("priority").notNull().default(3),
  reason: text("reason"),
  defaultFiltersJson: text("default_filters_json").notNull().default("{}"),
  ...timestamps,
});

export const rawItems = sqliteTable(
  "raw_items",
  {
    id: id(),
    sourceId: text("source_id").references(() => sources.id, {
      onDelete: "set null",
    }),
    sourceRunId: text("source_run_id").references(() => sourceRuns.id, {
      onDelete: "set null",
    }),
    sourceType: text("source_type").notNull(),
    title: text("title").notNull(),
    url: text("url"),
    summary: text("summary"),
    publishedAt: text("published_at"),
    capturedAt: text("captured_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    language: text("language"),
    region: text("region"),
    mediaType: text("media_type").notNull().default("article"),
    rawMetadataJson: text("raw_metadata_json").notNull().default("{}"),
    contentHash: text("content_hash"),
    manualStatus: text("manual_status"),
    ...timestamps,
  },
  (table) => [index("raw_items_source_type_idx").on(table.sourceType)],
);

export const eventClusters = sqliteTable("event_clusters", {
  id: id(),
  title: text("title").notNull(),
  summary: text("summary"),
  status: text("status").notNull().default("open"),
  priorityScore: integer("priority_score").notNull().default(0),
  noveltyScore: real("novelty_score").notNull().default(0),
  sourceCredibilityScore: real("source_credibility_score").notNull().default(0),
  evidenceCompletenessScore: real("evidence_completeness_score")
    .notNull()
    .default(0),
  assetRelevanceScore: real("asset_relevance_score").notNull().default(0),
  conversionScore: real("conversion_score").notNull().default(0),
  userMatchScore: real("user_match_score").notNull().default(0),
  cycle: text("cycle").notNull().default("now"),
  riskLevel: text("risk_level").notNull().default("medium"),
  coverageGapJson: text("coverage_gap_json").notNull().default("{}"),
  ...timestamps,
});

export const eventClusterItems = sqliteTable("event_cluster_items", {
  id: id(),
  eventClusterId: text("event_cluster_id")
    .notNull()
    .references(() => eventClusters.id, { onDelete: "cascade" }),
  rawItemId: text("raw_item_id")
    .notNull()
    .references(() => rawItems.id, { onDelete: "cascade" }),
  ...timestamps,
});

export const insightCards = sqliteTable("insight_cards", {
  id: id(),
  opportunityCandidateId: text("opportunity_candidate_id"),
  eventClusterId: text("event_cluster_id").references(() => eventClusters.id, { onDelete: "set null" }),
  manualRawItemId: text("manual_raw_item_id").references(() => rawItems.id, { onDelete: "set null" }),
  summaryZh: text("summary_zh").notNull().default(""),
  cycle: text("cycle").notNull().default("now"),
  cycleRationale: text("cycle_rationale").notNull().default(""),
  evidenceGapJson: text("evidence_gap_json").notNull().default("{}"),
  generationStatus: text("generation_status").notNull().default("generated"),
  model: text("model"),
  factsJson: text("facts_json").notNull().default("[]"),
  inferencesJson: text("inferences_json").notNull().default("[]"),
  hypothesesJson: text("hypotheses_json").notNull().default("[]"),
  risksJson: text("risks_json").notNull().default("[]"),
  confidence: text("confidence").notNull().default("medium"),
  researchQuestionsJson: text("research_questions_json").notNull().default("[]"),
  sourceLinksJson: text("source_links_json").notNull().default("[]"),
  title: text("title"), sensitiveSignalsJson: text("sensitive_signals_json").notNull().default("[]"),
  opportunityTypesJson: text("opportunity_types_json").notNull().default("[]"), impactObjectsJson: text("impact_objects_json").notNull().default("[]"),
  valuePathJson: text("value_path_json").notNull().default("{}"), scoreBreakdownJson: text("score_breakdown_json").notNull().default("{}"),
  sourceTraceJson: text("source_trace_json").notNull().default("[]"), evidenceMatrixJson: text("evidence_matrix_json").notNull().default("[]"),
  nextValidationActionsJson: text("next_validation_actions_json").notNull().default("[]"), counterEvidenceJson: text("counter_evidence_json").notNull().default("[]"),
  validationTaskDraftsJson: text("validation_task_drafts_json").notNull().default("[]"),
  ...timestamps,
});

export const hypotheses = sqliteTable("hypotheses", {
  id: id(),
  insightCardId: text("insight_card_id").references(() => insightCards.id, {
    onDelete: "set null",
  }),
  thesis: text("thesis").notNull(),
  status: text("status").notNull().default("observing"),
  relatedAssetsJson: text("related_assets_json").notNull().default("[]"),
  triggersJson: text("triggers_json").notNull().default("[]"),
  risksJson: text("risks_json").notNull().default("[]"),
  reviewAt: text("review_at"),
  lastEvidenceChangeAt: text("last_evidence_change_at"),
  ...timestamps,
});

export const evidence = sqliteTable("evidence", {
  id: id(),
  eventClusterId: text("event_cluster_id").references(() => eventClusters.id),
  insightCardId: text("insight_card_id").references(() => insightCards.id),
  hypothesisId: text("hypothesis_id").references(() => hypotheses.id),
  evidenceType: text("evidence_type").notNull(),
  sourceType: text("source_type").notNull(),
  title: text("title").notNull(),
  url: text("url"),
  capturedAt: text("captured_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  gapStatus: text("gap_status").notNull().default("present"),
  ...timestamps,
});

export const validationMetrics = sqliteTable("validation_metrics", {
  id: id(),
  hypothesisId: text("hypothesis_id").notNull().references(() => hypotheses.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  metricType: text("metric_type").notNull(),
  targetJson: text("target_json").notNull().default("{}"),
  ...timestamps,
});

export const reviewLogs = sqliteTable("review_logs", {
  id: id(),
  hypothesisId: text("hypothesis_id").notNull().references(() => hypotheses.id, { onDelete: "cascade" }),
  previousStatus: text("previous_status"),
  nextStatus: text("next_status").notNull(),
  note: text("note"),
  ...timestamps,
});

export const notifications = sqliteTable("notifications", {
  id: id(), hypothesisId: text("hypothesis_id").references(() => hypotheses.id, { onDelete: "cascade" }),
  eventClusterId: text("event_cluster_id").references(() => eventClusters.id, { onDelete: "set null" }),
  notificationType: text("notification_type").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  readAt: text("read_at"), ...timestamps,
});

export const learningNotes = sqliteTable("learning_notes", {
  id: id(), term: text("term").notNull(), title: text("title").notNull(),
  explanation: text("explanation").notNull(), sourceType: text("source_type").notNull().default("manual"),
  eventClusterId: text("event_cluster_id").references(() => eventClusters.id, { onDelete: "set null" }),
  insightCardId: text("insight_card_id").references(() => insightCards.id, { onDelete: "set null" }),
  hypothesisId: text("hypothesis_id").references(() => hypotheses.id, { onDelete: "set null" }),
  opportunityCandidateId: text("opportunity_candidate_id"),
  validationTaskId: text("validation_task_id"),
  riskTipsJson: text("risk_tips_json").notNull().default("[]"),
  examplesJson: text("examples_json").notNull().default("[]"), ...timestamps,
});

export const exportJobs = sqliteTable("export_jobs", {
  id: id(), exportType: text("export_type").notNull(), format: text("format").notNull(),
  itemCount: integer("item_count").notNull().default(0), safe: integer("safe", { mode: "boolean" }).notNull().default(true),
  issuesJson: text("issues_json").notNull().default("[]"), ...timestamps,
});

export * from "@/db/opportunity-schema";
