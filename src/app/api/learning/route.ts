import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { migrate } from "@/db/migrate";
import {
  createLearningNote,
  explainTerm,
  listLearningNotes,
} from "@/server/services/learning-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noteSchema = z.object({
  term: z.string().trim().min(1).max(80),
  explanation: z.string().trim().max(2_000).optional(),
  sourceType: z.string().trim().max(40).optional(),
  eventClusterId: z.string().min(1).optional(),
  insightCardId: z.string().min(1).optional(),
  hypothesisId: z.string().min(1).optional(),
  opportunityCandidateId: z.string().min(1).optional(),
  validationTaskId: z.string().min(1).optional(),
});

function errorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "学习笔记参数无效。", issues: error.issues }, { status: 400 });
  }
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "学习模式处理失败。" },
    { status: 500 },
  );
}

export async function GET(request: Request) {
  migrate();
  const term = new URL(request.url).searchParams.get("term")?.trim();
  const notes = await listLearningNotes();
  return NextResponse.json(term ? { explanation: explainTerm(term), notes } : { notes });
}

export async function POST(request: Request) {
  try {
    migrate();
    const payload = noteSchema.parse(await request.json());
    const note = await createLearningNote(payload);
    return NextResponse.json({ note, notes: await listLearningNotes() });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
