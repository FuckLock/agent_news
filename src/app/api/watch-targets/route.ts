import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { migrate } from "@/db/migrate";
import { watchTargetTypes } from "@/lib/watch-types";
import {
  createTargetAndRefresh,
  deleteTargetAndRefresh,
  listWatchTargetsWithMatches,
  updateTargetAndRefresh,
} from "@/server/services/watch-target-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const targetSchema = z.object({
  id: z.string().min(1).optional(),
  targetType: z.enum(watchTargetTypes),
  label: z.string().trim().min(1).max(80),
  priority: z.number().int().min(1).max(5),
  reason: z.string().trim().max(500).optional(),
  keywords: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
});

const deleteSchema = z.object({ id: z.string().min(1) });

function errorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "关注对象参数无效。", issues: error.issues }, { status: 400 });
  }
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "关注对象处理失败。" },
    { status: 500 },
  );
}

export async function GET() {
  migrate();
  return NextResponse.json({ targets: await listWatchTargetsWithMatches() });
}

export async function POST(request: Request) {
  try {
    migrate();
    const payload = targetSchema.parse(await request.json());
    return NextResponse.json(await createTargetAndRefresh(payload));
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    migrate();
    const payload = targetSchema.required({ id: true }).parse(await request.json());
    return NextResponse.json(await updateTargetAndRefresh(payload));
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    migrate();
    const payload = deleteSchema.parse(await request.json());
    return NextResponse.json(await deleteTargetAndRefresh(payload.id));
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
