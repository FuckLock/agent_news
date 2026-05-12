import { randomUUID } from "node:crypto";
import { db } from "@/db/client";
import { exportJobs, rawItems, sourceCredentials, validationTasks } from "@/db/schema";

const sensitivePatterns = [
  { label: "AI API Key", pattern: /sk-(?:ant|proj|[A-Za-z0-9]{20,})[A-Za-z0-9_-]*/g },
  { label: "Credential assignment", pattern: /(?:OPENAI_API_KEY|ANTHROPIC_API_KEY|FRED_API_KEY|YOUTUBE_API_KEY|API_KEY|USER_AGENT)\s*[:=]\s*["']?[^,\s"']+/gi },
  { label: "User-Agent credential", pattern: /User-Agent\s*[:=]\s*["']?[^,\n"']{6,}/gi },
  { label: "Internal stack frame", pattern: /\s+at\s+.*\((?:\/|[A-Za-z]:\\).*:\d+:\d+\)/g },
  { label: "AI prompt marker", pattern: /\b(system|developer|assistant|user)\s+prompt\b/gi },
  { label: "Local filesystem path", pattern: /(?:\/Users\/|\/home\/|[A-Za-z]:\\)[^\s,)"]+/g },
  { label: "XSS payload", pattern: /<script\b[\s\S]*?<\/script>|javascript:|on(?:error|load)\s*=/gi },
  { label: "Unauthorized full text marker", pattern: /\b(?:full[_ -]?text|article[_ -]?body|body[_ -]?html|transcript)\b\s*[:=]|未授权全文|全文内容/gi },
];

export type ExportAuditResult = {
  redactedText: string;
  safe: boolean;
  issues: string[];
};

export type SecurityAuditCheck = {
  detail: string;
  id: string;
  issues: string[];
  label: string;
  status: "pass" | "warn" | "fail";
};

export type SecurityAuditReport = {
  checks: SecurityAuditCheck[];
  generatedAt: string;
  issueCount: number;
  safe: boolean;
};

function auditText(content: string) {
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

export function auditExportText(content: string): ExportAuditResult {
  return auditText(content);
}

function parseRecord(value: string) {
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : {};
  } catch {
    return {};
  }
}

function metadataContainsFullText(value: string) {
  const metadata = parseRecord(value);
  const keys = Object.keys(metadata).join(" ");
  return /full[_-]?text|article[_-]?body|bodyHtml|transcript|html|content|正文|全文/i.test(keys);
}

function check(
  id: string,
  label: string,
  issues: string[],
  detail: string,
  status: SecurityAuditCheck["status"] = issues.length > 0 ? "fail" : "pass",
): SecurityAuditCheck {
  return { detail, id, issues, label, status };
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

export async function runSecurityAudit(): Promise<SecurityAuditReport> {
  const [exports, credentials, items, tasks] = await Promise.all([
    db.select().from(exportJobs),
    db.select().from(sourceCredentials),
    db.select().from(rawItems).limit(300),
    db.select().from(validationTasks),
  ]);

  const unsafeExports = exports.filter((job) => !job.safe);
  const credentialIssues = credentials.flatMap((credential) => {
    const issues: string[] = [];
    if (!credential.encryptedValue.startsWith("v1:")) {
      issues.push(`${credential.credentialKind} encrypted format invalid`);
    }
    if (!credential.maskedValue.startsWith("••••")) {
      issues.push(`${credential.credentialKind} masked value is not masked`);
    }
    issues.push(...auditText(credential.maskedValue).issues.map((issue) => `${credential.credentialKind}: ${issue}`));
    return issues;
  });
  const storedContentIssues = items.flatMap((item) => {
    const issues = auditText(`${item.title}\n${item.summary ?? ""}\n${item.rawMetadataJson}`).issues;
    if (metadataContainsFullText(item.rawMetadataJson) || (item.summary?.length ?? 0) > 2000) {
      issues.push(`raw item ${item.id} may contain unauthorized full text`);
    }
    return issues;
  });
  const boundaryWarnings = tasks
    .filter((task) => task.sourceBoundary === "v2Needed")
    .map((task) => `${task.title} needs V2 source boundary`);

  const checks = [
    check(
      "export-redaction",
      "导出隐私审计",
      unsafeExports.map((job) => `${job.exportType}:${job.format}:${job.issuesJson}`),
      `${exports.length} 次导出记录，${unsafeExports.length} 次触发脱敏或阻断。`,
    ),
    check(
      "credential-masking",
      "凭证遮罩审计",
      credentialIssues,
      `${credentials.length} 条凭证均需加密保存并只展示尾号遮罩。`,
    ),
    check(
      "stored-content",
      "Prompt / XSS / 未授权全文审计",
      storedContentIssues,
      `抽查 ${items.length} 条原始信息标题、摘要和元数据。`,
    ),
    check(
      "source-boundary",
      "来源边界审计",
      boundaryWarnings,
      `${tasks.length} 条验证任务中 ${boundaryWarnings.length} 条需要 V2 来源，不能当作 V1 自动验证。`,
      boundaryWarnings.length > 0 ? "warn" : "pass",
    ),
  ];

  return {
    checks,
    generatedAt: new Date().toISOString(),
    issueCount: checks.reduce((sum, item) => sum + item.issues.length, 0),
    safe: checks.every((item) => item.status !== "fail"),
  };
}
