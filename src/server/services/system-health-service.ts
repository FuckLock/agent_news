import { db } from "@/db/client";
import { migrate } from "@/db/migrate";
import { exportJobs, opportunityCandidates, rawItems, scanTasks, validationTasks } from "@/db/schema";
import { listFredSeries } from "@/server/repositories/source-repository";
import { listSourceSettings } from "@/server/repositories/source-settings-repository";
import { runSecurityAudit } from "@/server/services/security-audit-service";

function apiConfigured() {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

type HealthStatus = "ready" | "degraded" | "blocked";
type CheckStatus = "pass" | "warn" | "fail";

function check(id: string, label: string, status: CheckStatus, detail: string) {
  return { detail, id, label, status };
}

function summaryStatus(checks: Array<{ status: CheckStatus }>): HealthStatus {
  if (checks.some((item) => item.status === "fail")) {
    return "blocked";
  }
  if (checks.some((item) => item.status === "warn")) {
    return "degraded";
  }
  return "ready";
}

export async function getSystemHealth() {
  const databasePath = migrate();
  const [
    sources,
    fred,
    exports,
    raw,
    candidates,
    scans,
    tasks,
    security,
  ] = await Promise.all([
    listSourceSettings(),
    listFredSeries(),
    db.select().from(exportJobs),
    db.select().from(rawItems),
    db.select().from(opportunityCandidates),
    db.select().from(scanTasks),
    db.select().from(validationTasks),
    runSecurityAudit(),
  ]);
  const configuredCredentials = sources.filter((source) => source.credential?.configured);
  const maskedCredentials = configuredCredentials.filter((source) =>
    Boolean(source.credential?.maskedValue) &&
    source.credential?.maskedValue?.startsWith("••••") &&
    !source.credential?.maskedValue?.includes("sk-"),
  );
  const enabled = sources.filter((source) => source.enabled);
  const exhaustedBudgets = enabled.filter((source) => source.budget.dailyLimit > 0 && source.budget.remainingToday <= 0);
  const affectedSources = enabled
    .filter((source) => source.status !== "normal")
    .map((source) => ({
      name: source.name,
      reason: source.lastFailureReason ?? source.degradedReason ?? "来源处于降级或未配置状态。",
      status: source.status,
    }));
  const pendingValidationTasks = tasks.filter((task) => task.status === "pending" || task.status === "inProgress");
  const checks = [
    check("database", "数据库", "pass", `SQLite 已迁移，文件 ${databasePath.split(/[\\/]/).pop() ?? "sqlite"} 可访问。`),
    check(
      "source-health",
      "来源健康",
      affectedSources.length > 0 ? "warn" : "pass",
      `${enabled.length} 个启用来源，${affectedSources.length} 个不可用或降级。`,
    ),
    check(
      "credential-masking",
      "密钥遮罩",
      configuredCredentials.length === maskedCredentials.length ? "pass" : "fail",
      `${configuredCredentials.length} 条凭证，${maskedCredentials.length} 条只展示遮罩。`,
    ),
    check(
      "budgets",
      "采集预算",
      exhaustedBudgets.length > 0 ? "warn" : "pass",
      `${exhaustedBudgets.length} 个启用来源今日预算耗尽。`,
    ),
    check(
      "ai",
      "AI 配置",
      apiConfigured() ? "pass" : "warn",
      apiConfigured() ? "OpenAI 服务端 Key 已配置。" : "OPENAI_API_KEY 未配置，将使用本地降级卡片。",
    ),
    check(
      "opportunity-table",
      "机会候选表",
      "pass",
      `${candidates.length} 条候选，${candidates.filter((item) => item.status === "new").length} 条待处理。`,
    ),
    check(
      "scan-task-table",
      "扫描任务表",
      "pass",
      `${scans.length} 个扫描任务，${scans.filter((item) => item.enabled).length} 个启用。`,
    ),
    check(
      "validation-task-table",
      "验证任务表",
      "pass",
      `${tasks.length} 条验证任务，${pendingValidationTasks.length} 条待处理或进行中。`,
    ),
    check(
      "security",
      "安全审计",
      security.safe ? "pass" : "fail",
      `${security.checks.length} 项安全检查，${security.issueCount} 个问题。`,
    ),
  ];
  const status = summaryStatus(checks);

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      status,
      message: status === "ready"
        ? "本地交付门禁通过。"
        : status === "degraded"
          ? "系统可用，但存在降级来源、预算或 AI 配置缺口。"
          : "系统存在阻断级安全或凭证问题。",
    },
    checks,
    database: {
      ready: true,
      file: databasePath.split(/[\\/]/).pop() ?? "sqlite",
    },
    connectors: {
      total: sources.length,
      enabled: enabled.length,
      normal: enabled.filter((source) => source.status === "normal").length,
      degraded: enabled.filter((source) => source.status !== "normal").length,
      configuredCredentials: configuredCredentials.length,
      maskedCredentials: maskedCredentials.length,
      affectedSources,
    },
    budgets: {
      dailyLimit: sources.reduce((sum, source) => sum + source.budget.dailyLimit, 0),
      remainingToday: sources.reduce((sum, source) => sum + source.budget.remainingToday, 0),
      exhausted: exhaustedBudgets.map((source) => source.name),
    },
    ai: {
      configured: apiConfigured(),
      provider: "openai",
    },
    fred: {
      enabledSeries: fred.filter((series) => series.enabled).length,
      totalSeries: fred.length,
    },
    tables: {
      opportunityCandidates: {
        total: candidates.length,
        highPriority: candidates.filter((item) => item.priorityScore >= 70).length,
        ignored: candidates.filter((item) => Boolean(item.ignoredAt)).length,
        pendingValidation: candidates.filter((item) => item.status === "new").length,
      },
      rawItems: {
        total: raw.length,
      },
      scanTasks: {
        enabled: scans.filter((item) => item.enabled).length,
        failed: scans.filter((item) => item.status === "failed").length,
        total: scans.length,
      },
      validationTasks: {
        pending: tasks.filter((item) => item.status === "pending").length,
        inProgress: tasks.filter((item) => item.status === "inProgress").length,
        closed: tasks.filter((item) => item.status === "closed").length,
        v2Needed: tasks.filter((item) => item.sourceBoundary === "v2Needed").length,
        total: tasks.length,
      },
    },
    exports: {
      total: exports.length,
      lastSafe: exports[exports.length - 1]?.safe ?? null,
    },
    security,
  };
}
