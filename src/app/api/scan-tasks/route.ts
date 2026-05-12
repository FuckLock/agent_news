import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  createScanTaskFromTemplateAction,
  listScanTasksAction,
  saveScanTaskAction,
} from "@/server/actions/scan-task-actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: "输入格式无效。", issues: error.issues.map(({ path, message }) => ({ path, message })) },
      { status: 400 },
    );
  }

  return NextResponse.json(
    { error: error instanceof Error ? error.message : "请求处理失败。" },
    { status: 500 },
  );
}

export async function GET() {
  try {
    return NextResponse.json(await listScanTasksAction());
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const payload: unknown = await request.json();
    const isTemplateRequest =
      payload && typeof payload === "object" && "templateKey" in payload;
    const result = isTemplateRequest
      ? await createScanTaskFromTemplateAction(payload)
      : await saveScanTaskAction(payload);
    return NextResponse.json(result);
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
