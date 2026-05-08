import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { migrate } from "@/db/migrate";
import { ensureSchedulerStarted } from "@/server/jobs/scheduler";
import { saveManualLink } from "@/server/services/manual-link-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const manualLinkSchema = z.object({
  url: z.string().url().max(2_000),
  title: z.string().trim().max(240).optional(),
  summary: z.string().trim().max(2_000).optional(),
});

export async function POST(request: Request) {
  try {
    migrate();
    ensureSchedulerStarted();
    const payload = manualLinkSchema.parse(await request.json());
    const result = await saveManualLink(payload);

    return NextResponse.json(result);
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "手动链接格式无效。", issues: error.issues }, { status: 400 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "手动链接保存失败。" },
      { status: 500 },
    );
  }
}
