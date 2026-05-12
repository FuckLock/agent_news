import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  generateOpportunityCandidates,
  getTodayOpportunities,
  setOpportunityFavorite,
  setOpportunityStatus,
} from "@/server/services/opportunity-service";
import { opportunityCandidateStatusValues } from "@/lib/opportunity-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  status: z.enum(opportunityCandidateStatusValues).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

const generateSchema = z.object({
  action: z.literal("generate"),
  limit: z.number().int().min(1).max(200).optional(),
});

const statusSchema = z.object({
  action: z.literal("setStatus"),
  id: z.string().min(1),
  status: z.enum(opportunityCandidateStatusValues),
});

const favoriteSchema = z.object({
  action: z.literal("setFavorite"),
  id: z.string().min(1),
  isFavorite: z.boolean(),
});

const postSchema = z.discriminatedUnion("action", [
  generateSchema,
  statusSchema,
  favoriteSchema,
]);

function errorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: "机会候选参数无效。", issues: error.issues },
      { status: 400 },
    );
  }

  return NextResponse.json(
    { error: error instanceof Error ? error.message : "机会候选请求失败。" },
    { status: 500 },
  );
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const payload = querySchema.parse({
      status: url.searchParams.get("status") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
    });

    return NextResponse.json(await getTodayOpportunities(payload));
  } catch (error: unknown) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const payload = postSchema.parse(await request.json());

    if (payload.action === "generate") {
      return NextResponse.json({
        generation: await generateOpportunityCandidates({ limit: payload.limit }),
        opportunities: await getTodayOpportunities({ limit: payload.limit }),
      });
    }

    if (payload.action === "setFavorite") {
      return NextResponse.json({
        candidate: await setOpportunityFavorite({
          id: payload.id,
          isFavorite: payload.isFavorite,
        }),
      });
    }

    return NextResponse.json({
      candidate: await setOpportunityStatus({
        id: payload.id,
        status: payload.status,
      }),
    });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
