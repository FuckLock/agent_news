export const validationTaskStatusValues = [
  "draft",
  "pending",
  "inProgress",
  "evidenceAdded",
  "unableToVerify",
  "closed",
] as const;

export const validationEvidenceTypeValues = [
  "news",
  "primary",
  "data",
  "price",
  "counterEvidence",
  "manual",
] as const;

export type ValidationTaskStatus =
  (typeof validationTaskStatusValues)[number];
export type ValidationEvidenceType =
  (typeof validationEvidenceTypeValues)[number];

export const validationTaskStatusLabel: Record<ValidationTaskStatus, string> = {
  closed: "已关闭",
  draft: "待创建",
  evidenceAdded: "已补证",
  inProgress: "进行中",
  pending: "待验证",
  unableToVerify: "无法验证",
};

export const validationEvidenceTypeLabel: Record<ValidationEvidenceType, string> = {
  counterEvidence: "反方证据",
  data: "数据证据",
  manual: "人工补证",
  news: "新闻证据",
  price: "价格证据",
  primary: "一手证据",
};

export const sourceBoundaryLabel = {
  manualOnly: "人工处理",
  v1Connected: "V1 已接入来源",
  v2Needed: "V2 来源需求",
} as const;

export type ValidationTaskDraft = {
  title: string;
  evidenceType: ValidationEvidenceType;
  targetSources: string[];
  queryAction: string;
  completionCriteria: string;
  reviewAt?: string | null;
};

export type ValidationTaskView = ValidationTaskDraft & {
  id: string;
  opportunityCandidateId?: string | null;
  insightCardId?: string | null;
  hypothesisId?: string | null;
  evidenceId?: string | null;
  status: ValidationTaskStatus;
  priority: number;
  sourceBoundary: "v1Connected" | "manualOnly" | "v2Needed";
  resultSummary?: string | null;
  resultEvidence: string[];
  dueAt?: string | null;
  createdAt: string;
  updatedAt: string;
};
