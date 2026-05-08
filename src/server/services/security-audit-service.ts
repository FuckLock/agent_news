import { randomUUID } from "node:crypto";
import { db } from "@/db/client";
import { exportJobs } from "@/db/schema";

const sensitivePatterns = [
  { label: "AI API Key", pattern: /sk-(?:ant|proj)-[A-Za-z0-9_-]+/g },
  { label: "OpenAI env name", pattern: /OPENAI_API_KEY\s*[:=]\s*["']?[^,\s"']+/g },
  { label: "Anthropic env name", pattern: /ANTHROPIC_API_KEY\s*[:=]\s*["']?[^,\s"']+/g },
  { label: "Internal stack frame", pattern: /\s+at\s+.*\((?:\/|[A-Za-z]:\\).*:\d+:\d+\)/g },
  { label: "AI prompt marker", pattern: /\b(system|developer|assistant|user)\s+prompt\b/gi },
];

export type ExportAuditResult = {
  redactedText: string;
  safe: boolean;
  issues: string[];
};

export function auditExportText(content: string): ExportAuditResult {
  let redactedText = content;
  const issues = new Set<string>();

  for (const rule of sensitivePatterns) {
    if (rule.pattern.test(redactedText)) {
      issues.add(rule.label);
      redactedText = redactedText.replace(rule.pattern, "[REDACTED]");
    }
    rule.pattern.lastIndex = 0;
  }

  return { redactedText, safe: issues.size === 0, issues: [...issues] };
}

export async function recordExportJob(input: {
  exportType: string;
  format: string;
  itemCount: number;
  audit: ExportAuditResult;
}) {
  await db.insert(exportJobs).values({
    id: randomUUID(),
    exportType: input.exportType,
    format: input.format,
    itemCount: input.itemCount,
    safe: input.audit.safe,
    issuesJson: JSON.stringify(input.audit.issues),
  });
}

export function downloadHeaders(filename: string, contentType: string) {
  return {
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Content-Type": `${contentType}; charset=utf-8`,
    "X-Content-Type-Options": "nosniff",
  };
}
