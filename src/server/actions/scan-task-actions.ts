import { z } from "zod";
import { migrate } from "@/db/migrate";
import { dateRangeValues } from "@/lib/event-types";
import { opportunityTypeValues, sensitiveSignalValues } from "@/lib/opportunity-types";
import {
  scanTaskOutputFieldValues,
  scanTaskSourceValues,
  scanTaskStatusValues,
  scanTaskTemplateValues,
} from "@/lib/scan-task-types";
import {
  createScanTaskFromTemplate,
  listScanTaskTemplates,
  listScanTasks,
  saveScanTask,
} from "@/server/repositories/scan-task-repository";

const stringList = z.array(z.string().trim().min(1).max(120)).max(80);
const assetClassInputValues = ["equity", "rates", "fx", "credit", "commodity", "crypto"] as const;

const scanTaskSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  enabled: z.boolean(),
  status: z.enum(scanTaskStatusValues).default("enabled"),
  template: z.enum(scanTaskTemplateValues).default("custom"),
  refreshFrequencyMinutes: z.number().int().min(0).max(10_080),
  dailyBudget: z.number().int().min(0).max(1_000_000),
  keywords: stringList,
  entityIds: stringList.default([]),
  regions: stringList.default([]),
  languages: stringList.default([]),
  assetClasses: z.array(z.enum(assetClassInputValues)).max(8).default([]),
  dateRange: z.enum(dateRangeValues).default("week"),
  sources: z.array(z.enum(scanTaskSourceValues)).min(1).max(8),
  opportunityTypes: z.array(z.enum(opportunityTypeValues)).min(1).max(8),
  rules: z.object({
    sensitiveSignals: z.array(z.enum(sensitiveSignalValues)).min(1).max(10),
    requiredKeywords: stringList.default([]),
    excludedKeywords: stringList.default([]),
    minimumSourceCount: z.number().int().min(1).max(10),
  }),
  automationFlow: z.array(z.object({
    action: z.enum(["collect", "cluster", "detectSignals", "score", "generateCandidate"]),
    label: z.string().trim().min(1).max(120),
    order: z.number().int().min(1).max(10),
  })).min(1).max(8),
  outputFields: z.array(z.enum(scanTaskOutputFieldValues)).min(1).max(8),
});

const createFromTemplateSchema = z.object({
  templateKey: z.enum(scanTaskTemplateValues),
});

export async function listScanTasksAction() {
  "use server";

  migrate();
  return {
    tasks: await listScanTasks(),
    templates: listScanTaskTemplates(),
  };
}

export async function createScanTaskFromTemplateAction(payload: unknown) {
  "use server";

  migrate();
  const parsed = createFromTemplateSchema.parse(payload);
  const task = await createScanTaskFromTemplate(parsed.templateKey);
  return { task, tasks: await listScanTasks() };
}

export async function saveScanTaskAction(payload: unknown) {
  "use server";

  migrate();
  const parsed = scanTaskSchema.parse(payload);
  const task = await saveScanTask(parsed);
  return { task, tasks: await listScanTasks() };
}
