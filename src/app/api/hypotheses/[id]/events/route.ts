import { NextResponse } from "next/server";
import { migrate } from "@/db/migrate";
import { listHypothesisEvidenceTimeline } from "@/server/services/hypothesis-tracking-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    migrate();
    const { id } = await context.params;
    const events = await listHypothesisEvidenceTimeline(id);
    return NextResponse.json({ events });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "假设事件读取失败。" },
      { status: 500 },
    );
  }
}
