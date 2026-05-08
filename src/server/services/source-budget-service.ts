import {
  credentialRequirements,
  type ConnectorStatus,
  type SourceSettings,
} from "@/lib/source-types";
import { db } from "@/db/client";
import { sourceBudgets } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export type ConnectorTestResult = {
  ok: boolean;
  status: ConnectorStatus;
  runStatus: "success" | "failed" | "degraded";
  message: string;
};

export function getBudgetUsagePercent(source: SourceSettings) {
  const { dailyLimit, remainingToday } = source.budget;

  if (dailyLimit <= 0) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(((dailyLimit - remainingToday) / dailyLimit) * 100)));
}

export function getBudgetState(source: SourceSettings): ConnectorStatus | undefined {
  const { dailyLimit, remainingToday } = source.budget;

  if (dailyLimit > 0 && remainingToday <= 0) {
    return "quota_insufficient";
  }

  return undefined;
}

export function validateSourceForTest(
  source: SourceSettings,
  credentialPlaintext?: string,
): ConnectorTestResult {
  if (!source.enabled) {
    return {
      ok: false,
      status: "unconfigured",
      runStatus: "failed",
      message: "连接器未启用。",
    };
  }

  const budgetState = getBudgetState(source);
  if (budgetState) {
    return {
      ok: false,
      status: budgetState,
      runStatus: "failed",
      message: "今日调用预算已用完，请提高预算或等待重置。",
    };
  }

  if (
    source.refreshFrequencyMinutes > 0 &&
    source.budget.minimumRefreshIntervalMinutes > source.refreshFrequencyMinutes
  ) {
    return {
      ok: false,
      status: "degraded",
      runStatus: "degraded",
      message: "刷新频率低于最小间隔，已标记为降级。",
    };
  }

  if (source.connectorType === "rss" && source.config.rssUrls.length === 0) {
    return {
      ok: false,
      status: "unconfigured",
      runStatus: "failed",
      message: "RSS 至少需要一个订阅 URL。",
    };
  }

  const requirement = credentialRequirements[source.connectorType];
  if (requirement && !credentialPlaintext?.trim()) {
    const message =
      source.connectorType === "sec_edgar"
        ? "SEC EDGAR 测试必须先配置非空 User-Agent。"
        : `${requirement.label} 未配置。`;

    return {
      ok: false,
      status: "failed",
      runStatus: "failed",
      message,
    };
  }

  return {
    ok: true,
    status: "normal",
    runStatus: "success",
    message: "配置校验通过，连接器可加入采集队列。",
  };
}

export async function consumeSourceBudget(source: SourceSettings, unitsUsed: number) {
  if (source.budget.dailyLimit <= 0 || unitsUsed <= 0) {
    return source.budget.remainingToday;
  }

  const nextRemaining = Math.max(0, source.budget.remainingToday - unitsUsed);

  await db
    .update(sourceBudgets)
    .set({
      remainingToday: nextRemaining,
      updatedAt: sql`CURRENT_TIMESTAMP`,
    })
    .where(eq(sourceBudgets.sourceId, source.id));

  return nextRemaining;
}
