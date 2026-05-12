import { migrate } from "@/db/migrate";
import type { HypothesisStatus } from "@/lib/hypothesis-types";
import type { ValidationTaskDraft, ValidationTaskStatus } from "@/lib/validation-task-types";
import {
  findHypothesisIdByInsightCardId,
  recordHypothesisReview,
} from "@/server/repositories/hypothesis-repository";
import { findInsightCardById } from "@/server/repositories/insight-card-repository";
import {
  createValidationTask,
  listValidationTasks,
  updateValidationTask,
} from "@/server/repositories/validation-task-repository";

const v1SourceTerms = [
  "gdelt",
  "rss",
  "youtube",
  "sec",
  "edgar",
  "fred",
  "手动",
  "manual",
  "公司公告",
  "监管公告",
];

function sourceBoundary(draft: ValidationTaskDraft) {
  if (draft.evidenceType === "manual") {
    return "manualOnly" as const;
  }

  const joined = draft.targetSources.join(" ").toLowerCase();
  if (v1SourceTerms.some((term) => joined.includes(term))) {
    return "v1Connected" as const;
  }

  return "v2Needed" as const;
}

function draftPriority(draft: ValidationTaskDraft) {
  if (draft.evidenceType === "primary" || draft.evidenceType === "counterEvidence") {
    return 1;
  }
  if (draft.evidenceType === "price") {
    return 2;
  }
  return 3;
}

export async function createValidationTaskFromCard(input: {
  draftIndex?: number;
  insightCardId: string;
}) {
  migrate();
  const card = await findInsightCardById(input.insightCardId);
  if (!card) {
    throw new Error("机会解读卡片不存在。");
  }

  const draft = card.validationTaskDrafts[input.draftIndex ?? 0];
  if (!draft) {
    throw new Error("该卡片没有可创建的验证任务草案。");
  }

  const task = await createValidationTask({
    ...draft,
    createdFrom: "insight_card",
    hypothesisId: await findHypothesisIdByInsightCardId(card.id),
    insightCardId: card.id,
    opportunityCandidateId: card.opportunityCandidateId,
    priority: draftPriority(draft),
    sourceBoundary: sourceBoundary(draft),
  });
  if (!task) {
    throw new Error("验证任务创建失败。");
  }

  return task;
}

export async function createValidationTaskFromResearchQuestion(input: {
  evidenceType?: ValidationTaskDraft["evidenceType"];
  hypothesisId?: string;
  insightCardId?: string;
  opportunityCandidateId?: string;
  question: string;
  targetSources?: string[];
}) {
  migrate();
  const linkedHypothesisId = input.hypothesisId ??
    (input.insightCardId ? await findHypothesisIdByInsightCardId(input.insightCardId) : undefined);
  const task = await createValidationTask({
    completionCriteria: "记录可复核结论、来源边界和是否仍存在证据缺口。",
    createdFrom: "research_question",
    evidenceType: input.evidenceType ?? "manual",
    hypothesisId: linkedHypothesisId,
    insightCardId: input.insightCardId,
    opportunityCandidateId: input.opportunityCandidateId,
    priority: 3,
    queryAction: input.question.trim(),
    reviewAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    sourceBoundary: input.evidenceType && input.evidenceType !== "manual" ? "v1Connected" : "manualOnly",
    targetSources: input.targetSources?.length ? input.targetSources : ["人工复核", "已接入来源检索"],
    title: `研究问题 · ${input.question.trim().slice(0, 48)}`,
  });
  if (!task) {
    throw new Error("研究问题验证任务创建失败。");
  }

  return task;
}

export async function getValidationTasks(input: {
  hypothesisId?: string;
  insightCardId?: string;
  opportunityCandidateId?: string;
  status?: ValidationTaskStatus;
} = {}) {
  migrate();
  return listValidationTasks(input);
}

export async function setValidationTaskStatus(input: {
  hypothesisReviewNote?: string;
  hypothesisStatus?: HypothesisStatus;
  id: string;
  resultEvidence?: string[];
  resultSummary?: string | null;
  status: ValidationTaskStatus;
}) {
  migrate();
  const task = await updateValidationTask(input);
  if (!task) {
    throw new Error("验证任务不存在。");
  }

  if (input.hypothesisStatus && task.hypothesisId) {
    await recordHypothesisReview({
      hypothesisId: task.hypothesisId,
      nextStatus: input.hypothesisStatus,
      note: input.hypothesisReviewNote?.trim() ||
        input.resultSummary?.trim() ||
        `验证任务「${task.title}」更新为「${task.status}」。`,
    });
  }

  return task;
}
