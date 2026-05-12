import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { insightCardRequestSchema } from "@/server/ai/schemas/insight-card-schema";
import {
  generateInsightCard,
  getCachedInsightCard,
} from "@/server/services/insight-card-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "机会解读卡片参数无效。", issues: error.issues }, { status: 400 });
  }

  return NextResponse.json(
    { error: error instanceof Error ? error.message : "机会解读卡片处理失败。" },
    { status: 500 },
  );
}

function paramsToPayload(searchParams: URLSearchParams) {
  return {
    eventClusterId: searchParams.get("eventClusterId") ?? undefined,
    manualRawItemId: searchParams.get("manualRawItemId") ?? undefined,
    opportunityCandidateId: searchParams.get("opportunityCandidateId") ?? undefined,
  };
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const reference = insightCardRequestSchema.parse(paramsToPayload(url.searchParams));
    const result = await getCachedInsightCard(reference);

    return NextResponse.json(result);
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json();
    const reference = insightCardRequestSchema.parse(payload);
    const result = await generateInsightCard(reference);

    return NextResponse.json(result);
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
