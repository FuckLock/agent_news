import type { Confidence, Cycle, Risk } from "@/lib/design-tokens";

export const sensitiveSignalValues = [
  "anomalyHeat",
  "policyPivot",
  "supplyDemandGap",
  "regulatoryChange",
  "corporateAction",
  "capitalExpenditure",
  "financingMna",
  "productLaunch",
  "priceDataPending",
  "userDemandShift",
] as const;

export const opportunityTypeValues = [
  "equityEtf",
  "commodity",
  "cryptoAsset",
  "fxRates",
  "startup",
  "contentTraffic",
  "toolService",
  "learningLead",
] as const;

export const opportunityCandidateStatusValues = [
  "new",
  "reviewing",
  "saved",
  "ignored",
  "converted",
] as const;

export type SensitiveSignal = (typeof sensitiveSignalValues)[number];
export type OpportunityType = (typeof opportunityTypeValues)[number];
export type OpportunityCandidateStatus =
  (typeof opportunityCandidateStatusValues)[number];

export const sensitiveSignalLabel: Record<SensitiveSignal, string> = {
  anomalyHeat: "异常升温",
  policyPivot: "政策拐点",
  supplyDemandGap: "供需缺口",
  regulatoryChange: "监管变化",
  corporateAction: "公司动作",
  capitalExpenditure: "资本开支",
  financingMna: "融资并购",
  productLaunch: "产品发布",
  priceDataPending: "价格/数据待验证",
  userDemandShift: "需求变化",
};

export const opportunityTypeLabel: Record<OpportunityType, string> = {
  equityEtf: "股票/ETF",
  commodity: "商品",
  cryptoAsset: "加密资产",
  fxRates: "汇率/利率",
  startup: "创业机会",
  contentTraffic: "内容/流量",
  toolService: "工具/服务",
  learningLead: "学习线索",
};

export type OpportunityScoreBreakdown = {
  sensitivity: number;
  valuePath: number;
  evidenceStrength: number;
  attentionTiming: number;
  counterEvidenceRisk: number;
  total: number;
  reasons: string[];
};

export type OpportunityValuePath = {
  fromEvent: string;
  transmission: string;
  possibleOutcomes: string[];
  impactedObjects: string[];
  noTradeInstruction: true;
};

export type OpportunityEvidenceGap = {
  presentEvidence: string[];
  missingEvidence: string[];
  missingSources: string[];
  priceEvidenceMissing: boolean;
  counterEvidenceMissing: boolean;
  note: string;
};

export type OpportunitySourceTrace = {
  rawItemId?: string | null;
  sourceType: string;
  sourceClass?: string | null;
  title: string;
  url?: string | null;
  capturedAt?: string | null;
};

export type OpportunityValidationAction = {
  evidenceType: string;
  targetSources: string[];
  queryAction: string;
  completionCriteria: string;
  reviewAt?: string | null;
};

export type OpportunityCounterEvidence = {
  condition: string;
  evidenceNeeded: string;
  riskImpact: "low" | "medium" | "high";
};

export type OpportunityCandidateView = {
  id: string;
  eventClusterId?: string | null;
  scanTaskId?: string | null;
  title: string;
  summary?: string | null;
  status: OpportunityCandidateStatus;
  sensitiveSignals: SensitiveSignal[];
  opportunityTypes: OpportunityType[];
  impactObjects: string[];
  valuePath: OpportunityValuePath;
  evidenceGap: OpportunityEvidenceGap;
  nextValidationActions: OpportunityValidationAction[];
  counterEvidence: OpportunityCounterEvidence[];
  sourceTrace: OpportunitySourceTrace[];
  score: OpportunityScoreBreakdown;
  cycle: Cycle;
  riskLevel: Risk;
  confidence: Confidence;
  generatedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type TodayOpportunitySummary = {
  generatedAt: string;
  candidates: OpportunityCandidateView[];
  highSensitivityCount: number;
  pendingValidationCount: number;
  sourceHealthLabel: string;
  disclaimer: string;
};
