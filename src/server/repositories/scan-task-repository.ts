import { randomUUID } from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { scanTasks } from "@/db/schema";
import type {
  ScanTaskConfig,
  ScanTaskOutputField,
  ScanTaskSource,
  ScanTaskStatus,
  ScanTaskTemplateConfig,
  ScanTaskTemplate,
} from "@/lib/scan-task-types";
import type { OpportunityType, SensitiveSignal } from "@/lib/opportunity-types";

type ScanTaskRow = typeof scanTasks.$inferSelect;
export type SaveScanTaskInput = Omit<
  ScanTaskConfig,
  "createdAt" | "updatedAt" | "lastRunAt" | "nextRunAt" | "coverageGap" | "lastFailureReason"
>;

type Template = ScanTaskTemplateConfig;

const defaultAutomation = [
  { action: "collect" as const, label: "获取最新消息", order: 1 },
  { action: "detectSignals" as const, label: "判断敏感信号", order: 2 },
  { action: "generateCandidate" as const, label: "拆解机会路径", order: 3 },
];

export const scanTaskTemplates: Template[] = [
  template("globalPolicyFunding", "全球政策资金 + 产业链机会", ["政策资金", "产业链", "补贴"], ["gdelt", "rss", "secEdgar", "fred"], ["policyPivot", "capitalExpenditure"], ["equityEtf", "toolService"]),
  template("crossMarketAnomaly", "跨市场价格异常", ["价格异常", "利率", "能源"], ["gdelt", "fred", "manualLink", "v2SourceReference"], ["priceDataPending", "anomalyHeat"], ["commodity", "fxRates"]),
  template("companyAnnouncements", "公司公告与资本开支", ["capex", "guidance", "supply"], ["rss", "secEdgar", "manualLink"], ["corporateAction", "capitalExpenditure"], ["equityEtf", "startup"]),
  template("industrySupplyDemand", "行业供需异常", ["库存", "订单", "缺口"], ["gdelt", "rss", "youtubeMetadata"], ["supplyDemandGap", "userDemandShift"], ["startup", "contentTraffic", "toolService"]),
  template("custom", "自定义扫描任务", ["关键词"], ["gdelt", "rss", "manualLink"], ["anomalyHeat"], ["learningLead"]),
];

function template(templateKey: ScanTaskTemplate, name: string, keywords: string[], sources: ScanTaskSource[], signals: SensitiveSignal[], types: OpportunityType[]): Template {
  return {
    assetClasses: [], automationFlow: defaultAutomation, dateRange: "week", description: "按 V1 已接入来源生成待验证机会候选。",
    dailyBudget: 0, enabled: true, entityIds: [], keywords, languages: ["zh", "en"], name, opportunityTypes: types,
    outputFields: ["candidateTitle", "sensitiveSignals", "opportunityTypes", "scoreBreakdown", "valuePath", "evidenceGap", "nextValidationActions"],
    refreshFrequencyMinutes: 360,
    regions: [], rules: { excludedKeywords: [], minimumSourceCount: 1, requiredKeywords: keywords, sensitiveSignals: signals },
    sources, status: "enabled", template: templateKey,
  };
}

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function toTask(row: ScanTaskRow): ScanTaskConfig {
  const coverageGap = parseJson<Partial<ScanTaskConfig["coverageGap"]>>(
    row.coverageGapJson,
    {},
  );

  return {
    id: row.id, name: row.name, description: row.description, enabled: row.enabled,
    status: row.status as ScanTaskStatus, template: row.templateKey as ScanTaskTemplate,
    keywords: parseJson(row.keywordsJson, []), entityIds: parseJson(row.entityIdsJson, []),
    regions: parseJson(row.regionsJson, []), languages: parseJson(row.languagesJson, []),
    assetClasses: parseJson(row.assetClassesJson, []), dateRange: row.timeWindow as ScanTaskConfig["dateRange"],
    sources: parseJson(row.sourceTypesJson, []), opportunityTypes: parseJson(row.opportunityTypesJson, []),
    rules: parseJson(row.sensitivityRulesJson, { excludedKeywords: [], minimumSourceCount: 1, requiredKeywords: [], sensitiveSignals: [] }),
    automationFlow: parseJson(row.automationFlowJson, defaultAutomation),
    outputFields: parseJson(row.outputFieldsJson, []), createdAt: row.createdAt, updatedAt: row.updatedAt,
    coverageGap: {
      missingSources: coverageGap.missingSources ?? [],
      reasons: coverageGap.reasons ?? [],
    },
    dailyBudget: row.dailyBudget, lastFailureReason: row.lastFailureReason, lastRunAt: row.lastRunAt,
    nextRunAt: row.nextRunAt, refreshFrequencyMinutes: row.refreshFrequencyMinutes,
  };
}

function values(input: SaveScanTaskInput) {
  const status = input.enabled
    ? input.status === "paused" ? "enabled" : input.status
    : "paused";

  return {
    assetClassesJson: JSON.stringify(input.assetClasses), automationFlowJson: JSON.stringify(input.automationFlow),
    description: input.description, enabled: input.enabled, entityIdsJson: JSON.stringify(input.entityIds), exclusionRulesJson: JSON.stringify({ excludedKeywords: input.rules.excludedKeywords }),
    keywordsJson: JSON.stringify(input.keywords), languagesJson: JSON.stringify(input.languages), name: input.name,
    opportunityTypesJson: JSON.stringify(input.opportunityTypes), outputFieldsJson: JSON.stringify(input.outputFields),
    regionsJson: JSON.stringify(input.regions), sensitivityRulesJson: JSON.stringify(input.rules),
    dailyBudget: input.dailyBudget, refreshFrequencyMinutes: input.refreshFrequencyMinutes,
    sourceTypesJson: JSON.stringify(input.sources), status,
    templateKey: input.template, timeWindow: input.dateRange, updatedAt: sql`CURRENT_TIMESTAMP`,
  };
}

export async function listScanTasks() {
  const rows = await db.select().from(scanTasks).orderBy(desc(scanTasks.updatedAt));
  return rows.map(toTask);
}

export function listScanTaskTemplates() {
  return scanTaskTemplates;
}

export async function createScanTaskFromTemplate(templateKey: ScanTaskTemplate) {
  const selected = scanTaskTemplates.find((item) => item.template === templateKey) ?? scanTaskTemplates[0];
  const id = randomUUID();
  await db.insert(scanTasks).values({ id, ...values({ ...selected, id }) });
  return getScanTask(id);
}

export async function saveScanTask(input: SaveScanTaskInput) {
  const existing = input.id ? await findScanTask(input.id) : undefined;
  if (!existing) {
    const id = input.id || randomUUID();
    await db.insert(scanTasks).values({ id, ...values({ ...input, id }) });
    return getScanTask(id);
  }

  await db.update(scanTasks).set(values(input)).where(eq(scanTasks.id, input.id));
  return getScanTask(input.id);
}

export async function getScanTask(id: string) {
  const task = await findScanTask(id);
  if (!task) {
    throw new Error("扫描任务不存在。");
  }
  return task;
}

async function findScanTask(id: string) {
  const row = await db.query.scanTasks.findFirst({ where: eq(scanTasks.id, id) });
  return row ? toTask(row) : undefined;
}
