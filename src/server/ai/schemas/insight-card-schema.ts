import { z } from "zod";
import { cycleFilterValues } from "@/lib/event-types";

const cycleValues = cycleFilterValues.filter((value) => value !== "all") as [
  "now",
  "oneToThree",
  "threeToTwelve",
  "long",
];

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
  relatedAssets: z.array(z.string().min(1)).max(8),
  validationSignals: z.array(z.string().min(1)).min(1).max(8),
});

export const evidenceGapSchema = z.object({
  presentEvidence: z.array(z.string().min(1)),
  missingEvidence: z.array(z.string().min(1)),
  missingSources: z.array(z.string().min(1)),
  priceEvidenceMissing: z.boolean(),
  note: z.string().min(1),
});

export const insightCardOutputSchema = z.object({
  summaryZh: z.string().min(1),
  facts: z.array(factSchema).min(1).max(8),
  inferences: z.array(inferenceSchema).min(1).max(6),
  hypotheses: z.array(hypothesisSchema).min(1).max(4),
  risks: z.array(z.string().min(1)).min(1).max(8),
  confidence: z.enum(["low", "medium", "high"]),
  cycle: z.enum(cycleValues),
  cycleRationale: z.string().min(1),
  evidenceGap: evidenceGapSchema,
  researchQuestions: z.array(z.string().min(1)).min(1).max(8),
  sourceLinks: z.array(sourceLinkSchema).min(1).max(12),
});

export type InsightCardOutput = z.infer<typeof insightCardOutputSchema>;

export const insightCardJsonSchema = {
  additionalProperties: false,
  properties: {
    summaryZh: { type: "string" },
    facts: {
      items: {
        additionalProperties: false,
        properties: {
          claim: { type: "string" },
          sourceRawItemIds: { items: { type: "string" }, type: "array" },
        },
        required: ["claim", "sourceRawItemIds"],
        type: "object",
      },
      type: "array",
    },
    inferences: {
      items: {
        additionalProperties: false,
        properties: {
          statement: { type: "string" },
          reasoning: { type: "string" },
          confidence: { enum: ["low", "medium", "high"], type: "string" },
        },
        required: ["statement", "reasoning", "confidence"],
        type: "object",
      },
      type: "array",
    },
    hypotheses: {
      items: {
        additionalProperties: false,
        properties: {
          thesis: { type: "string" },
          relatedAssets: { items: { type: "string" }, type: "array" },
          validationSignals: { items: { type: "string" }, type: "array" },
        },
        required: ["thesis", "relatedAssets", "validationSignals"],
        type: "object",
      },
      type: "array",
    },
    risks: { items: { type: "string" }, type: "array" },
    confidence: { enum: ["low", "medium", "high"], type: "string" },
    cycle: { enum: cycleValues, type: "string" },
    cycleRationale: { type: "string" },
    evidenceGap: {
      additionalProperties: false,
      properties: {
        presentEvidence: { items: { type: "string" }, type: "array" },
        missingEvidence: { items: { type: "string" }, type: "array" },
        missingSources: { items: { type: "string" }, type: "array" },
        priceEvidenceMissing: { type: "boolean" },
        note: { type: "string" },
      },
      required: ["presentEvidence", "missingEvidence", "missingSources", "priceEvidenceMissing", "note"],
      type: "object",
    },
    researchQuestions: { items: { type: "string" }, type: "array" },
    sourceLinks: {
      items: {
        additionalProperties: false,
        properties: {
          rawItemId: { type: "string" },
          sourceType: { type: "string" },
          title: { type: "string" },
          url: { type: ["string", "null"] },
        },
        required: ["rawItemId", "sourceType", "title", "url"],
        type: "object",
      },
      type: "array",
    },
  },
  required: [
    "summaryZh",
    "facts",
    "inferences",
    "hypotheses",
    "risks",
    "confidence",
    "cycle",
    "cycleRationale",
    "evidenceGap",
    "researchQuestions",
    "sourceLinks",
  ],
  type: "object",
} as const;

export const insightCardRequestSchema = z
  .object({
    eventClusterId: z.string().min(1).optional(),
    forceRefresh: z.boolean().optional(),
    manualRawItemId: z.string().min(1).optional(),
  })
  .refine((value) => Boolean(value.eventClusterId) !== Boolean(value.manualRawItemId), {
    message: "eventClusterId 和 manualRawItemId 必须且只能提供一个。",
  });
