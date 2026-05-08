import { NextResponse } from "next/server";
import { getTodayBriefing } from "@/server/services/event-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const briefing = await getTodayBriefing();
    return NextResponse.json({ briefing });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "今日简报读取失败。" },
      { status: 500 },
    );
  }
}
