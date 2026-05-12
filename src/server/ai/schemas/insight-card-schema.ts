import { z } from "zod";
import { cycleFilterValues } from "@/lib/event-types";
import { opportunityTypeValues, sensitiveSignalValues } from "@/lib/opportunity-types";
import { validationEvidenceTypeValues } from "@/lib/validation-task-types";

const cycleValues = cycleFilterValues.filter((value) => value !== "all") as [
  "now",
  "oneToThree",
  "threeToTwelve",
  "long",
];

const stringArray = z.array(z.string().min(1));

export const sourceLinkSchema = z.object({
  rawItemId: z.string().min(1),
  sourceType: z.string().min(1),
  title: z.string().min(1),
  url: z.string().url().nullable(),
});

export const factSchema = z.object({
  claim: z.string().min(1),
  sourceRawItemIds: z.array(z.string().min(1)).min(1).max(5),
});

export const inferenceSchema = z.object({
  statement: z.string().min(1),
  reasoning: z.string().min(1),
  confidence: z.enum(["low", "medium", "high"]),
});

export const hypothesisSchema = z.object({
  thesis: z.string().min(1),
  relatedAssets: stringArray.max(8),
  validationSignals: stringArray.min(1).max(8),
});

export const evidenceGapSchema = z.object({
  presentEvidence: stringArray,
  missingEvidence: stringArray,
  missingSources: stringArray,
  priceEvidenceMissing: z.boolean(),
  counterEvidenceMissing: z.boolean(),
  note: z.string().min(1),
});

const valuePathSchema = z.object({
  fromEvent: z.string().min(1),
  impactedObjects: stringArray.min(1).max(12),
  noTradeInstruction: z.literal(true),
  possibleOutcomes: stringArray.min(1).max(6),
  transmission: z.string().min(1),
});

const scoreBreakdownSchema = z.object({
  attentionTiming: z.number().min(0).max(25),
  counterEvidenceRisk: z.number().min(-20).max(0),
  evidenceStrength: z.number().min(0).max(25),
  reasons: stringArray.max(12),
  sensitivity: z.number().min(0).max(30),
  total: z.number().min(0).max(100),
  valuePath: z.number().min(0).max(30),
});

const sourceTraceSchema = z.object({
  capturedAt: z.string().nullable(),
  rawItemId: z.string().nullable(),
  sourceClass: z.string().nullable(),
  sourceType: z.string().min(1),
  title: z.string().min(1),
  url: z.string().url().nullable(),
});

const evidenceMatrixItemSchema = z.object({
  evidenceType: z.string().min(1),
  note: z.string().min(1),
  sourceCount: z.number().int().min(0),
  status: z.enum(["present", "missing", "weak"]),
});

const validationActionSchema = z.object({
  completionCriteria: z.string().min(1),
  evidenceType: z.enum(validationEvidenceTypeValues),
  queryAction: z.string().min(1),
  reviewAt: z.string().nullable(),
  targetSources: stringArray.max(8),
});

const counterEvidenceSchema = z.object({
  condition: z.string().min(1),
  evidenceNeeded: z.string().min(1),
  riskImpact: z.enum(["low", "medium", "high"]),
});

const validationTaskDraftSchema = z.object({
  completionCriteria: z.string().min(1),
  evidenceType: z.enum(validationEvidenceTypeValues),
  queryAction: z.string().min(1),
  reviewAt: z.string().nullable(),
  targetSources: stringArray.max(8),
  title: z.string().min(1),
});

export const insightCardOutputSchema = z.object({
  title: z.string().min(1),
  summaryZh: z.string().min(1),
  sensitiveSignals: z.array(z.enum(sensitiveSignalValues)).min(1).max(8),
  opportunityTypes: z.array(z.enum(opportunityTypeValues)).min(1).max(8),
  impactObjects: stringArray.min(1).max(12),
  facts: z.array(factSchema).min(1).max(8),
  inferences: z.array(inferenceSchema).min(1).max(6),
  hypotheses: z.array(hypothesisSchema).min(1).max(4),
  valuePath: valuePathSchema,
  scoreBreakdown: scoreBreakdownSchema,
  sourceTrace: z.array(sourceTraceSchema).min(1).max(12),
  evidenceMatrix: z.array(evidenceMatrixItemSchema).min(1).max(8),
  nextValidationActions: z.array(validationActionSchema).min(1).max(8),
  counterEvidence: z.array(counterEvidenceSchema).min(1).max(6),
  validationTaskDrafts: z.array(validationTaskDraftSchema).min(1).max(8),
  risks: stringArray.min(1).max(8),
  confidence: z.enum(["low", "medium", "high"]),
  cycle: z.enum(cycleValues),
  cycleRationale: z.string().min(1),
  evidenceGap: evidenceGapSchema,
  researchQuestions: stringArray.min(1).max(8),
  sourceLinks: z.array(sourceLinkSchema).min(1).max(12),
});

export type InsightCardOutput = z.infer<typeof insightCardOutputSchema>;

const stringArrayJson = { items: { type: "string" }, type: "array" } as const;
const nonEmptyStringArrayJson = { ...stringArrayJson, minItems: 1 } as const;
const nullableString = { type: ["string", "null"] } as const;

const objectJson = (properties: Record<string, unknown>, required: string[]) => ({
  additionalProperties: false,
  properties,
  required,
  type: "object",
});

const arrayJson = (item: unknown, minItems?: number) => ({
  ...(minItems ? { minItems } : {}),
  items: item,
  type: "array",
});

export const insightCardJsonSchema = objectJson({
  title: { type: "string" },
  summaryZh: { type: "string" },
  sensitiveSignals: { items: { enum: sensitiveSignalValues, type: "string" }, type: "array" },
  opportunityTypes: { items: { enum: opportunityTypeValues, type: "string" }, type: "array" },
  impactObjects: nonEmptyStringArrayJson,
  facts: arrayJson(objectJson({
    claim: { type: "string" },
    sourceRawItemIds: stringArrayJson,
  }, ["claim", "sourceRawItemIds"]), 1),
  inferences: arrayJson(objectJson({
    confidence: { enum: ["low", "medium", "high"], type: "string" },
    reasoning: { type: "string" },
    statement: { type: "string" },
  }, ["statement", "reasoning", "confidence"]), 1),
  hypotheses: arrayJson(objectJson({
    relatedAssets: stringArrayJson,
    thesis: { type: "string" },
    validationSignals: stringArrayJson,
  }, ["thesis", "relatedAssets", "validationSignals"]), 1),
  valuePath: objectJson({
    fromEvent: { type: "string" },
    impactedObjects: nonEmptyStringArrayJson,
    noTradeInstruction: { const: true, type: "boolean" },
    possibleOutcomes: nonEmptyStringArrayJson,
    transmission: { type: "string" },
  }, ["fromEvent", "transmission", "possibleOutcomes", "impactedObjects", "noTradeInstruction"]),
  scoreBreakdown: objectJson({
    attentionTiming: { type: "number" },
    counterEvidenceRisk: { type: "number" },
    evidenceStrength: { type: "number" },
    reasons: stringArrayJson,
    sensitivity: { type: "number" },
    total: { type: "number" },
    valuePath: { type: "number" },
  }, ["sensitivity", "valuePath", "evidenceStrength", "attentionTiming", "counterEvidenceRisk", "total", "reasons"]),
  sourceTrace: arrayJson(objectJson({
    capturedAt: nullableString,
    rawItemId: nullableString,
    sourceClass: nullableString,
    sourceType: { type: "string" },
    title: { type: "string" },
    url: nullableString,
  }, ["rawItemId", "sourceType", "sourceClass", "title", "url", "capturedAt"]), 1),
  evidenceMatrix: arrayJson(objectJson({
    evidenceType: { type: "string" },
    note: { type: "string" },
    sourceCount: { type: "number" },
    status: { enum: ["present", "missing", "weak"], type: "string" },
  }, ["evidenceType", "status", "sourceCount", "note"]), 1),
  nextValidationActions: arrayJson(objectJson({
    completionCriteria: { type: "string" },
    evidenceType: { enum: validationEvidenceTypeValues, type: "string" },
    queryAction: { type: "string" },
    reviewAt: nullableString,
    targetSources: stringArrayJson,
  }, ["evidenceType", "targetSources", "queryAction", "completionCriteria", "reviewAt"]), 1),
  counterEvidence: arrayJson(objectJson({
    condition: { type: "string" },
    evidenceNeeded: { type: "string" },
    riskImpact: { enum: ["low", "medium", "high"], type: "string" },
  }, ["condition", "evidenceNeeded", "riskImpact"]), 1),
  validationTaskDrafts: arrayJson(objectJson({
    completionCriteria: { type: "string" },
    evidenceType: { enum: validationEvidenceTypeValues, type: "string" },
    queryAction: { type: "string" },
    reviewAt: nullableString,
    targetSources: stringArrayJson,
    title: { type: "string" },
  }, ["title", "evidenceType", "targetSources", "queryAction", "completionCriteria", "reviewAt"]), 1),
  risks: nonEmptyStringArrayJson,
  confidence: { enum: ["low", "medium", "high"], type: "string" },
  cycle: { enum: cycleValues, type: "string" },
  cycleRationale: { type: "string" },
  evidenceGap: objectJson({
    counterEvidenceMissing: { type: "boolean" },
    missingEvidence: stringArrayJson,
    missingSources: stringArrayJson,
    note: { type: "string" },
    presentEvidence: stringArrayJson,
    priceEvidenceMissing: { type: "boolean" },
  }, ["presentEvidence", "missingEvidence", "missingSources", "priceEvidenceMissing", "counterEvidenceMissing", "note"]),
  researchQuestions: nonEmptyStringArrayJson,
  sourceLinks: arrayJson(objectJson({
    rawItemId: { type: "string" },
    sourceType: { type: "string" },
    title: { type: "string" },
    url: nullableString,
  }, ["rawItemId", "sourceType", "title", "url"]), 1),
}, [
  "title",
  "summaryZh",
  "sensitiveSignals",
  "opportunityTypes",
  "impactObjects",
  "facts",
  "inferences",
  "hypotheses",
  "valuePath",
  "scoreBreakdown",
  "sourceTrace",
  "evidenceMatrix",
  "nextValidationActions",
  "counterEvidence",
  "validationTaskDrafts",
  "risks",
  "confidence",
  "cycle",
  "cycleRationale",
  "evidenceGap",
  "researchQuestions",
  "sourceLinks",
]);

export const insightCardRequestSchema = z
  .object({
    eventClusterId: z.string().min(1).optional(),
    forceRefresh: z.boolean().optional(),
    manualRawItemId: z.string().min(1).optional(),
    opportunityCandidateId: z.string().min(1).optional(),
  })
  .refine(
    (value) => [value.eventClusterId, value.manualRawItemId, value.opportunityCandidateId].filter(Boolean).length === 1,
    { message: "eventClusterId、manualRawItemId、opportunityCandidateId 必须且只能提供一个。" },
  );
