import { NextResponse } from "next/server";
import { getSystemHealth } from "@/server/services/system-health-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getSystemHealth());
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "系统健康检查失败。" },
      { status: 500 },
    );
  }
}
