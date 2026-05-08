import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  assetClassValues,
  cycleFilterValues,
  dateRangeValues,
  evidenceFilterValues,
  riskFilterValues,
} from "@/lib/event-types";
import { getEventFeed } from "@/server/services/event-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const eventQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  dateRange: z.enum(dateRangeValues).default("today"),
  cycle: z.enum(cycleFilterValues).default("all"),
  risk: z.enum(riskFilterValues).default("all"),
  assetClass: z.enum(assetClassValues).default("all"),
  evidence: z.enum(evidenceFilterValues).default("all"),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

function paramsToObject(searchParams: URLSearchParams) {
  return Object.fromEntries(searchParams.entries());
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const filters = eventQuerySchema.parse(paramsToObject(url.searchParams));
    const events = await getEventFeed(filters);

    return NextResponse.json({ events, filters });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "信息流筛选参数无效。", issues: error.issues }, { status: 400 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "信息流读取失败。" },
      { status: 500 },
    );
  }
}
