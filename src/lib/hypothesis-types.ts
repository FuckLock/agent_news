import type { Cycle, Confidence } from "@/lib/design-tokens";
import type { InsightCardView } from "@/lib/insight-card-types";

export const hypothesisStatuses = [
  "observing",
  "validating",
  "strengthened",
  "weakened",
  "realized",
  "invalidated",
  "archived",
] as const;

export type HypothesisStatus = (typeof hypothesisStatuses)[number];

export const hypothesisStatusLabel: Record<HypothesisStatus, string> = {
  archived: "已归档",
  invalidated: "已失效",
  observing: "观察中",
  realized: "已兑现",
  strengthened: "增强",
  validating: "待验证",
  weakened: "削弱",
};

export type ValidationMetricView = {
  id: string;
  label: string;
  metricType: string;
  target: Record<string, unknown>;
};

export type ReviewLogView = {
  id: string;
  previousStatus?: HypothesisStatus | null;
  nextStatus: HypothesisStatus;
  note?: string | null;
  createdAt: string;
};

export type HypothesisView = {
  id: string;
  insightCardId?: string | null;
  thesis: string;
  status: HypothesisStatus;
  relatedAssets: string[];
  triggers: string[];
  risks: string[];
  reviewAt?: string | null;
  lastEvidenceChangeAt?: string | null;
  createdAt: string;
  updatedAt: string;
  cycle: Cycle;
  confidence: Confidence;
  summaryZh?: string;
  metrics: ValidationMetricView[];
  reviews: ReviewLogView[];
  card?: InsightCardView;
};

export type EvidenceTimelineItem = {
  id: string;
  eventClusterId?: string | null;
  evidenceType: string;
  sourceType: string;
  title: string;
  url?: string | null;
  capturedAt: string;
  gapStatus: string;
};

export type NotificationView = {
  id: string;
  hypothesisId?: string | null;
  eventClusterId?: string | null;
  notificationType: string;
  title: string;
  body: string;
  readAt?: string | null;
  createdAt: string;
};
