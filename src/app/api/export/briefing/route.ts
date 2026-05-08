import { NextResponse } from "next/server";
import { migrate } from "@/db/migrate";
import { briefingToCsv } from "@/server/services/export-csv-service";
import { briefingToMarkdown } from "@/server/services/export-markdown-service";
import { getTodayBriefing } from "@/server/services/event-service";
import {
  auditExportText,
  downloadHeaders,
  recordExportJob,
} from "@/server/services/security-audit-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function formatParam(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = params.get("format") === "csv" ? "csv" : "markdown";
  const date = params.get("date")?.trim() || new Date().toISOString().slice(0, 10);
  return { date, format };
}

export async function GET(request: Request) {
  try {
    migrate();
    const { date, format } = formatParam(request);
    const briefing = await getTodayBriefing();
    const raw = format === "csv" ? briefingToCsv(briefing) : briefingToMarkdown(briefing, date);
    const audit = auditExportText(raw);
    await recordExportJob({
      audit,
      exportType: "briefing",
      format,
      itemCount: briefing.topEvents.length,
    });

    return new NextResponse(audit.redactedText, {
      headers: downloadHeaders(
        `global-alpha-briefing-${date}.${format === "csv" ? "csv" : "md"}`,
        format === "csv" ? "text/csv" : "text/markdown",
      ),
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "简报导出失败。" },
      { status: 500 },
    );
  }
}
