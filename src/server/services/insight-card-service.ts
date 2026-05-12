import { migrate } from "@/db/migrate";
import type { InsightCardView } from "@/lib/insight-card-types";
import { createStructuredResponse, getOpenAiConfigStatus } from "@/server/ai/openai-client";
import {
  buildInsightCardPrompt,
  insightCardInstructions,
} from "@/server/ai/prompts/insight-card";
import {
  insightCardJsonSchema,
  insightCardOutputSchema,
  type InsightCardOutput,
} from "@/server/ai/schemas/insight-card-schema";
import {
  findInsightCard,
  loadInsightGenerationSource,
  saveInsightCard,
  type InsightCardReference,
  type InsightGenerationSource,
} from "@/server/repositories/insight-card-repository";
import {
  buildFallbackInsightCard,
  constrainInsightCardSources,
} from "@/server/services/insight-card-local-output";

async function generateWithAi(source: InsightGenerationSource) {
  const response = await createStructuredResponse({
    instructions: insightCardInstructions,
    jsonSchema: insightCardJsonSchema,
    prompt: buildInsightCardPrompt(source),
    schemaName: "insight_card",
  });
  const parsed: unknown = JSON.parse(response.text);
  const card = constrainInsightCardSources(insightCardOutputSchema.parse(parsed), source);

  return {
    card,
    model: response.model,
  };
}

export async function getCachedInsightCard(reference: InsightCardReference) {
  migrate();
  const status = getOpenAiConfigStatus();
  const card = await findInsightCard(reference);

  return {
    aiConfigured: status.configured,
    card,
  };
}

export async function generateInsightCard(input: InsightCardReference & { forceRefresh?: boolean }) {
  migrate();
  const reference = {
    eventClusterId: input.eventClusterId,
    manualRawItemId: input.manualRawItemId,
    opportunityCandidateId: input.opportunityCandidateId,
  };
  const status = getOpenAiConfigStatus();

  if (!input.forceRefresh) {
    const cached = await findInsightCard(reference);
    if (cached) {
      return { aiConfigured: status.configured, card: cached };
    }
  }

  const source = await loadInsightGenerationSource(reference);
  if (source.rawItems.length === 0) {
    throw new Error("Insight card requires at least one source item.");
  }

  let output: { card: InsightCardOutput; model?: string };
  let generationStatus: InsightCardView["generationStatus"] = "generated";

  if (status.configured) {
    try {
      output = await generateWithAi(source);
    } catch (error: unknown) {
      generationStatus = "degraded";
      output = {
        card: buildFallbackInsightCard(source, error instanceof Error ? error.message : "AI 输出校验失败。"),
        model: status.model,
      };
    }
  } else {
    generationStatus = "degraded";
    output = {
      card: buildFallbackInsightCard(source, "OPENAI_API_KEY 未配置，已生成本地降级卡片。"),
      model: status.model,
    };
  }

  const card = await saveInsightCard({
    card: output.card,
    generationStatus,
    model: output.model,
    reference,
  });

  return {
    aiConfigured: status.configured,
    card,
  };
}

export async function generateResearchQuestions(reference: InsightCardReference) {
  const result = await generateInsightCard(reference);

  return {
    aiConfigured: result.aiConfigured,
    questions: result.card?.researchQuestions ?? [],
  };
}
