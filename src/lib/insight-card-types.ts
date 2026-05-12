import type { Cycle, Confidence } from "@/lib/design-tokens";
import type {
  OpportunityCounterEvidence,
  OpportunityScoreBreakdown,
  OpportunitySourceTrace,
  OpportunityType,
  OpportunityValidationAction,
  OpportunityValuePath,
  SensitiveSignal,
} from "@/lib/opportunity-types";
import type { ValidationTaskDraft } from "@/lib/validation-task-types";

export type InsightSourceLink = {
  rawItemId: string;
  sourceType: string;
  title: string;
  url: string | null;
};

export type InsightFact = {
  claim: string;
  sourceRawItemIds: string[];
};

export type InsightInference = {
  statement: string;
  reasoning: string;
  confidence: Confidence;
};

export type InsightHypothesis = {
  thesis: string;
  relatedAssets: string[];
  validationSignals: string[];
};

export type InsightEvidenceGap = {
  presentEvidence: string[];
  missingEvidence: string[];
  missingSources: string[];
  priceEvidenceMissing: boolean;
  counterEvidenceMissing: boolean;
  note: string;
};

export type InsightEvidenceMatrixItem = {
  evidenceType: string;
  status: "present" | "missing" | "weak";
  sourceCount: number;
  note: string;
};

export type InsightCardView = {
  id: string;
  opportunityCandidateId?: string | null;
  eventClusterId?: string | null;
  manualRawItemId?: string | null;
  title?: string | null;
  summaryZh: string;
  sensitiveSignals: SensitiveSignal[];
  opportunityTypes: OpportunityType[];
  impactObjects: string[];
  facts: InsightFact[];
  inferences: InsightInference[];
  hypotheses: InsightHypothesis[];
  valuePath?: OpportunityValuePath;
  scoreBreakdown?: OpportunityScoreBreakdown;
  sourceTrace: OpportunitySourceTrace[];
  evidenceMatrix: InsightEvidenceMatrixItem[];
  nextValidationActions: OpportunityValidationAction[];
  counterEvidence: OpportunityCounterEvidence[];
  validationTaskDrafts: ValidationTaskDraft[];
  risks: string[];
  confidence: Confidence;
  cycle: Cycle;
  cycleRationale: string;
  evidenceGap: InsightEvidenceGap;
  researchQuestions: string[];
  sourceLinks: InsightSourceLink[];
  generationStatus: "generated" | "degraded" | "failed";
  model?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InsightCardApiResponse = {
  aiConfigured: boolean;
  card?: InsightCardView;
  error?: string;
};
