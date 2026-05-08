import type { Cycle, Confidence } from "@/lib/design-tokens";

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
  note: string;
};

export type InsightCardView = {
  id: string;
  eventClusterId?: string | null;
  manualRawItemId?: string | null;
  summaryZh: string;
  facts: InsightFact[];
  inferences: InsightInference[];
  hypotheses: InsightHypothesis[];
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
