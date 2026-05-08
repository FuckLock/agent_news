import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { migrate } from "@/db/migrate";
import { readNotifications, refreshNotifications } from "@/server/services/notification-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const readSchema = z.object({
  all: z.boolean().optional(),
  notificationId: z.string().min(1).optional(),
});

export async function GET() {
  migrate();
  return NextResponse.json(await refreshNotifications());
}

export async function PATCH(request: Request) {
  try {
    migrate();
    const payload = readSchema.parse(await request.json());
    return NextResponse.json(await readNotifications(payload));
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "通知参数无效。", issues: error.issues }, { status: 400 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "通知处理失败。" },
      { status: 500 },
    );
  }
}
