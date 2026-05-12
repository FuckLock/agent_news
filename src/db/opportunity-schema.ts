import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { eventClusters, evidence, hypotheses, insightCards } from "@/db/schema";

const id = () => text("id").primaryKey().$defaultFn(() => randomUUID());
const timestamps = { createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`), updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`) };

export const scanTasks = sqliteTable(
  "scan_tasks",
  {
    id: id(), name: text("name").notNull(), description: text("description"),
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
    status: text("status").notNull().default("enabled"), templateKey: text("template_key").notNull().default("custom"),
    perspective: text("perspective").notNull().default("global"), keywordsJson: text("keywords_json").notNull().default("[]"),
    entityIdsJson: text("entity_ids_json").notNull().default("[]"), regionsJson: text("regions_json").notNull().default("[]"),
    languagesJson: text("languages_json").notNull().default("[]"), industriesJson: text("industries_json").notNull().default("[]"),
    assetClassesJson: text("asset_classes_json").notNull().default("[]"), sourceTypesJson: text("source_types_json").notNull().default("[]"),
    connectorIdsJson: text("connector_ids_json").notNull().default("[]"), timeWindow: text("time_window").notNull().default("week"),
    opportunityTypesJson: text("opportunity_types_json").notNull().default("[]"), sensitivityRulesJson: text("sensitivity_rules_json").notNull().default("{}"),
    exclusionRulesJson: text("exclusion_rules_json").notNull().default("{}"), outputFieldsJson: text("output_fields_json").notNull().default("[]"),
    automationFlowJson: text("automation_flow_json").notNull().default("[]"), refreshFrequencyMinutes: integer("refresh_frequency_minutes").notNull().default(360),
    dailyBudget: integer("daily_budget").notNull().default(0), lastRunAt: text("last_run_at"), nextRunAt: text("next_run_at"),
    coverageGapJson: text("coverage_gap_json").notNull().default("{}"), lastFailureReason: text("last_failure_reason"),
    metadataJson: text("metadata_json").notNull().default("{}"), ...timestamps,
  },
  (table) => [index("scan_tasks_enabled_status_idx").on(table.enabled, table.status)],
);

export const opportunityCandidates = sqliteTable(
  "opportunity_candidates",
  {
    id: id(), eventClusterId: text("event_cluster_id").references(() => eventClusters.id, { onDelete: "set null" }),
    scanTaskId: text("scan_task_id").references(() => scanTasks.id, { onDelete: "set null" }),
    title: text("title").notNull(), summary: text("summary"), status: text("status").notNull().default("new"),
    priorityScore: integer("priority_score").notNull().default(0), sensitivityScore: real("sensitivity_score").notNull().default(0),
    valuePathScore: real("value_path_score").notNull().default(0), evidenceStrengthScore: real("evidence_strength_score").notNull().default(0),
    attentionTimingScore: real("attention_timing_score").notNull().default(0), counterEvidenceRiskScore: real("counter_evidence_risk_score").notNull().default(0),
    sensitiveSignalsJson: text("sensitive_signals_json").notNull().default("[]"), opportunityTypesJson: text("opportunity_types_json").notNull().default("[]"),
    impactObjectsJson: text("impact_objects_json").notNull().default("[]"), valuePathJson: text("value_path_json").notNull().default("{}"),
    evidenceGapJson: text("evidence_gap_json").notNull().default("{}"), nextValidationActionsJson: text("next_validation_actions_json").notNull().default("[]"),
    counterEvidenceJson: text("counter_evidence_json").notNull().default("[]"), sourceTraceJson: text("source_trace_json").notNull().default("[]"),
    scoringReasonsJson: text("scoring_reasons_json").notNull().default("[]"), cycle: text("cycle").notNull().default("now"),
    riskLevel: text("risk_level").notNull().default("medium"), confidence: text("confidence").notNull().default("medium"),
    sourceCount: integer("source_count").notNull().default(0), impactWindow: text("impact_window"),
    isFavorite: integer("is_favorite", { mode: "boolean" }).notNull().default(false), ignoredAt: text("ignored_at"),
    convertedHypothesisId: text("converted_hypothesis_id").references(() => hypotheses.id, { onDelete: "set null" }), convertedAt: text("converted_at"), generatedAt: text("generated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    metadataJson: text("metadata_json").notNull().default("{}"), ...timestamps,
  },
  (table) => [
    index("opportunity_candidates_status_score_idx").on(table.status, table.priorityScore),
    index("opportunity_candidates_event_idx").on(table.eventClusterId),
    index("opportunity_candidates_scan_task_idx").on(table.scanTaskId),
  ],
);

export const validationTasks = sqliteTable(
  "validation_tasks",
  {
    id: id(), opportunityCandidateId: text("opportunity_candidate_id").references(() => opportunityCandidates.id, { onDelete: "set null" }),
    insightCardId: text("insight_card_id").references(() => insightCards.id, { onDelete: "set null" }),
    hypothesisId: text("hypothesis_id").references(() => hypotheses.id, { onDelete: "set null" }),
    evidenceId: text("evidence_id").references(() => evidence.id, { onDelete: "set null" }),
    title: text("title").notNull(), status: text("status").notNull().default("pending"),
    evidenceType: text("evidence_type").notNull(), targetSourcesJson: text("target_sources_json").notNull().default("[]"),
    queryAction: text("query_action").notNull(), completionCriteria: text("completion_criteria").notNull().default(""),
    dueAt: text("due_at"), reviewAt: text("review_at"), resultSummary: text("result_summary"),
    resultEvidenceJson: text("result_evidence_json").notNull().default("[]"), sourceBoundary: text("source_boundary").notNull().default("v1Connected"),
    createdFrom: text("created_from").notNull().default("manual"), priority: integer("priority").notNull().default(3),
    metadataJson: text("metadata_json").notNull().default("{}"), ...timestamps,
  },
  (table) => [
    index("validation_tasks_status_idx").on(table.status),
    index("validation_tasks_opportunity_idx").on(table.opportunityCandidateId),
    index("validation_tasks_hypothesis_idx").on(table.hypothesisId),
  ],
);

export const embeddingVectors = sqliteTable(
  "embedding_vectors",
  {
    id: id(), targetType: text("target_type").notNull(), targetId: text("target_id").notNull(),
    embeddingJson: text("embedding_json").notNull(), model: text("model").notNull(), dimensions: integer("dimensions").notNull(),
    contentHash: text("content_hash").notNull(), metadataJson: text("metadata_json").notNull().default("{}"), ...timestamps,
  },
  (table) => [index("embedding_vectors_target_idx").on(table.targetType, table.targetId)],
);
