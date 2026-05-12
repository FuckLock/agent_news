import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { insightCardRequestSchema } from "@/server/ai/schemas/insight-card-schema";
import { generateResearchQuestions } from "@/server/services/insight-card-service";
import { createValidationTaskFromResearchQuestion } from "@/server/services/validation-task-service";
import { validationEvidenceTypeValues } from "@/lib/validation-task-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const taskSchema = z.object({
  action: z.literal("createValidationTask"),
  evidenceType: z.enum(validationEvidenceTypeValues).optional(),
  hypothesisId: z.string().min(1).optional(),
  insightCardId: z.string().min(1).optional(),
  opportunityCandidateId: z.string().min(1).optional(),
  question: z.string().trim().min(1).max(500),
  targetSources: z.array(z.string().trim().min(1)).max(8).optional(),
});

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json();
    const record = payload && typeof payload === "object" && !Array.isArray(payload)
      ? payload as Record<string, unknown>
      : {};
    if (record.action === "createValidationTask") {
      const task = await createValidationTaskFromResearchQuestion(taskSchema.parse(payload));
      return NextResponse.json({ task });
    }

    const reference = insightCardRequestSchema.parse(payload);
    const result = await generateResearchQuestions(reference);

    return NextResponse.json(result);
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "研究问题参数无效。", issues: error.issues }, { status: 400 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "研究问题生成失败。" },
      { status: 500 },
    );
  }
}
