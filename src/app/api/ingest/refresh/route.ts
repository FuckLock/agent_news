import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { migrate } from "@/db/migrate";
import { ensureSchedulerStarted } from "@/server/jobs/scheduler";
import { runManualSourceRefresh } from "@/server/jobs/source-refresh-job";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const refreshSchema = z.object({
  sourceIds: z.array(z.string().min(1)).max(20).optional(),
});

async function readPayload(request: Request) {
  const body = await request.text();
  return body ? refreshSchema.parse(JSON.parse(body) as unknown) : {};
}

export async function POST(request: Request) {
  try {
    migrate();
    ensureSchedulerStarted();
    const payload = await readPayload(request);
    const job = await runManualSourceRefresh(payload.sourceIds);

    return NextResponse.json(job);
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "刷新参数无效。", issues: error.issues }, { status: 400 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "刷新任务创建失败。" },
      { status: 500 },
    );
  }
}
