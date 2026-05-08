import { NextResponse } from "next/server";
import { testSourceAction } from "@/server/actions/source-actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ sourceId: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { sourceId } = await context.params;
    const response = await testSourceAction(sourceId);
    return NextResponse.json(response, {
      status: response.result.ok ? 200 : 422,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "连接器测试失败。" },
      { status: 500 },
    );
  }
}
