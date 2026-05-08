import { NextResponse } from "next/server";
import { migrate } from "@/db/migrate";
import { hypothesisStatuses, type HypothesisStatus } from "@/lib/hypothesis-types";
import { hypothesesToCsv } from "@/server/services/export-csv-service";
import { hypothesesToMarkdown } from "@/server/services/export-markdown-service";
import { listHypotheses } from "@/server/repositories/hypothesis-repository";
import {
  auditExportText,
  downloadHeaders,
  recordExportJob,
} from "@/server/services/security-audit-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseRequest(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = params.get("format") === "csv" ? "csv" : "markdown";
  const status = params.get("status");
  return {
    format,
    status: hypothesisStatuses.includes(status as HypothesisStatus) ? status as HypothesisStatus : undefined,
  };
}

export async function GET(request: Request) {
  try {
    migrate();
    const { format, status } = parseRequest(request);
    const all = await listHypotheses();
    const selected = status ? all.filter((hypothesis) => hypothesis.status === status) : all;
    const raw = format === "csv" ? hypothesesToCsv(selected) : hypothesesToMarkdown(selected);
    const audit = auditExportText(raw);
    await recordExportJob({
      audit,
      exportType: "hypotheses",
      format,
      itemCount: selected.length,
    });

    return new NextResponse(audit.redactedText, {
      headers: downloadHeaders(
        `global-alpha-hypotheses.${format === "csv" ? "csv" : "md"}`,
        format === "csv" ? "text/csv" : "text/markdown",
      ),
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "假设导出失败。" },
      { status: 500 },
    );
  }
}
