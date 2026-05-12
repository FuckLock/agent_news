import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { getTodayOpportunities } from "@/server/services/opportunity-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const payload = querySchema.parse({
      limit: url.searchParams.get("limit") ?? undefined,
    });
    const opportunities = await getTodayOpportunities(payload);

    return NextResponse.json({
      ...opportunities,
      state: {
        hasCandidates: opportunities.candidates.length > 0,
        hasHighSensitivity: opportunities.highSensitivityCount > 0,
        hasPendingValidation: opportunities.pendingValidationCount > 0,
      },
    });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "今日机会参数无效。", issues: error.issues }, { status: 400 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "今日机会读取失败。" },
      { status: 500 },
    );
  }
}
