import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { insightCardRequestSchema } from "@/server/ai/schemas/insight-card-schema";
import { generateResearchQuestions } from "@/server/services/insight-card-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json();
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
