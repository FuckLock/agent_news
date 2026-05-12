import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  createValidationTaskFromCard,
  getValidationTasks,
  setValidationTaskStatus,
} from "@/server/services/validation-task-service";
import { validationTaskStatusValues } from "@/lib/validation-task-types";
import { hypothesisStatuses } from "@/lib/hypothesis-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  hypothesisId: z.string().min(1).optional(),
  insightCardId: z.string().min(1).optional(),
  opportunityCandidateId: z.string().min(1).optional(),
  status: z.enum(validationTaskStatusValues).optional(),
});

const createSchema = z.object({
  draftIndex: z.number().int().min(0).max(20).optional(),
  insightCardId: z.string().min(1),
});

const updateSchema = z.object({
  hypothesisReviewNote: z.string().trim().max(2_000).optional(),
  hypothesisStatus: z.enum(hypothesisStatuses).optional(),
  id: z.string().min(1),
  resultEvidence: z.array(z.string().min(1)).max(20).optional(),
  resultSummary: z.string().trim().max(2_000).nullable().optional(),
  status: z.enum(validationTaskStatusValues),
});

function errorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "验证任务参数无效。", issues: error.issues }, { status: 400 });
  }

  return NextResponse.json(
    { error: error instanceof Error ? error.message : "验证任务请求失败。" },
    { status: 500 },
  );
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const payload = querySchema.parse({
      hypothesisId: url.searchParams.get("hypothesisId") ?? undefined,
      insightCardId: url.searchParams.get("insightCardId") ?? undefined,
      opportunityCandidateId: url.searchParams.get("opportunityCandidateId") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });

    return NextResponse.json({ tasks: await getValidationTasks(payload) });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const payload = createSchema.parse(await request.json());
    return NextResponse.json({
      task: await createValidationTaskFromCard(payload),
    });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const payload = updateSchema.parse(await request.json());
    return NextResponse.json({
      task: await setValidationTaskStatus(payload),
    });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
