import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { migrate } from "@/db/migrate";
import { hypothesisStatuses } from "@/lib/hypothesis-types";
import {
  createHypothesisFromCard,
  listHypotheses,
  recordHypothesisReview,
} from "@/server/repositories/hypothesis-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  insightCardId: z.string().min(1),
  reviewAt: z.string().min(1).optional(),
  thesis: z.string().trim().min(1).optional(),
});

const reviewSchema = z.object({
  hypothesisId: z.string().min(1),
  nextStatus: z.enum(hypothesisStatuses),
  note: z.string().trim().max(2_000).optional(),
});

function errorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "假设参数无效。", issues: error.issues }, { status: 400 });
  }

  return NextResponse.json(
    { error: error instanceof Error ? error.message : "假设处理失败。" },
    { status: 500 },
  );
}

export async function GET() {
  migrate();
  return NextResponse.json({ hypotheses: await listHypotheses() });
}

export async function POST(request: Request) {
  try {
    migrate();
    const payload = createSchema.parse(await request.json());
    const hypothesis = await createHypothesisFromCard(payload);

    return NextResponse.json({ hypothesis });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    migrate();
    const payload = reviewSchema.parse(await request.json());
    const hypothesis = await recordHypothesisReview(payload);

    return NextResponse.json({ hypothesis });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
