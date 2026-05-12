import type { Confidence } from "@/lib/design-tokens";
import type {
  OpportunityCounterEvidence,
  OpportunityEvidenceGap,
  OpportunitySourceTrace,
  OpportunityType,
  OpportunityValidationAction,
  OpportunityValuePath,
  SensitiveSignal,
} from "@/lib/opportunity-types";
import type { ScanTaskConfig } from "@/lib/scan-task-types";
import { calculateCoverageGap } from "@/server/pipeline/coverage-gap";
import type { NormalizedRawItem } from "@/server/pipeline/normalize-raw-item";
import { classifySourceCredibility } from "@/server/pipeline/source-credibility";

export type DetectableCluster = {
  id: string;
  title: string;
  summary?: string | null;
  priorityScore: number;
  noveltyScore: number;
  sourceCredibilityScore: number;
  evidenceCompletenessScore: number;
  assetRelevanceScore: number;
  conversionScore: number;
  userMatchScore: number;
  cycle: string;
  riskLevel: string;
};

export type OpportunityDetection = {
  title: string;
  summary: string;
  sensitiveSignals: SensitiveSignal[];
  opportunityTypes: OpportunityType[];
  impactObjects: string[];
  valuePath: OpportunityValuePath;
  evidenceGap: OpportunityEvidenceGap;
  nextValidationActions: OpportunityValidationAction[];
  counterEvidence: OpportunityCounterEvidence[];
  sourceTrace: OpportunitySourceTrace[];
  confidence: Confidence;
  sourceCount: number;
  impactWindow: string;
  reasons: string[];
};

type KeywordRule<T extends string> = {
  value: T;
  patterns: string[];
  reason: string;
};

const sensitiveSignalRules: Array<KeywordRule<SensitiveSignal>> = [
  { value: "policyPivot", patterns: ["policy", "fed", "fomc", "rate", "subsidy", "tariff", "sanction", "政策", "补贴", "降息", "加息", "关税"], reason: "政策、利率或财政资金相关词命中" },
  { value: "regulatoryChange", patterns: ["regulation", "regulator", "sec", "antitrust", "export control", "compliance", "监管", "合规", "反垄断"], reason: "监管或合规变化相关词命中" },
  { value: "supplyDemandGap", patterns: ["supply", "demand", "inventory", "shortage", "backlog", "order", "opec", "库存", "订单", "缺口", "供需", "短缺"], reason: "供需、库存或订单异常相关词命中" },
  { value: "corporateAction", patterns: ["earnings", "guidance", "buyback", "filing", "dividend", "spin-off", "财报", "指引", "回购", "公告"], reason: "公司公告或经营动作相关词命中" },
  { value: "capitalExpenditure", patterns: ["capex", "factory", "plant", "fab", "data center", "investment", "build", "建厂", "资本开支", "数据中心"], reason: "资本开支或产能建设相关词命中" },
  { value: "financingMna", patterns: ["funding", "financing", "acquisition", "merger", "m&a", "ipo", "融资", "收购", "并购", "上市"], reason: "融资、并购或 IPO 相关词命中" },
  { value: "productLaunch", patterns: ["launch", "release", "product", "model", "chip", "ai", "上线", "发布", "新品", "模型", "芯片"], reason: "产品发布或技术迭代相关词命中" },
  { value: "userDemandShift", patterns: ["search", "traffic", "users", "subscription", "viral", "youtube", "需求", "用户", "流量", "订阅"], reason: "用户需求或流量变化相关词命中" },
];

const opportunityTypeRules: Array<KeywordRule<OpportunityType>> = [
  { value: "equityEtf", patterns: ["stock", "equity", "earnings", "guidance", "sec_edgar", "nasdaq", "nyse", "etf", "股票", "财报"], reason: "股票、ETF 或公司披露相关词命中" },
  { value: "commodity", patterns: ["oil", "gas", "lng", "copper", "gold", "wheat", "energy", "commodity", "brent", "wti", "原油", "黄金", "铜", "能源"], reason: "商品或能源相关词命中" },
  { value: "cryptoAsset", patterns: ["crypto", "bitcoin", "ethereum", "btc", "eth", "stablecoin", "加密", "比特币", "以太坊"], reason: "加密资产相关词命中" },
  { value: "fxRates", patterns: ["fed", "rate", "yield", "treasury", "dollar", "usd", "eur", "yen", "currency", "fred", "利率", "国债", "汇率", "美元"], reason: "汇率、利率或宏观数据相关词命中" },
  { value: "startup", patterns: ["startup", "saas", "ai", "tool", "marketplace", "developer", "创业", "工具", "服务"], reason: "创业或新服务机会相关词命中" },
  { value: "contentTraffic", patterns: ["youtube", "search", "social", "media", "traffic", "creator", "内容", "流量", "社媒"], reason: "内容或流量分发相关词命中" },
  { value: "toolService", patterns: ["api", "software", "automation", "workflow", "platform", "tool", "软件", "自动化", "平台"], reason: "工具、API 或软件服务相关词命中" },
  { value: "learningLead", patterns: ["analysis", "research", "education", "learn", "policy", "regulation", "研究", "学习", "政策", "监管"], reason: "研究、学习或政策理解线索相关词命中" },
];

function textFor(cluster: DetectableCluster, items: NormalizedRawItem[]) {
  return [
    cluster.title,
    cluster.summary,
    cluster.cycle,
    cluster.riskLevel,
    items.map((item) => `${item.title} ${item.summary ?? ""} ${item.sourceType} ${item.terms.join(" ")} ${item.entities.join(" ")}`).join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function includesAny(text: string, patterns: string[]) {
  return patterns.some((pattern) => text.includes(pattern.toLowerCase()));
}

function unique<T>(values: T[]) {
  return [...new Set(values)];
}

function inferSensitiveSignals(input: {
  cluster: DetectableCluster;
  items: NormalizedRawItem[];
  text: string;
  scanTask?: ScanTaskConfig;
}): { signals: SensitiveSignal[]; reasons: string[] } {
  const signals: SensitiveSignal[] = [];
  const reasons: string[] = [];

  if (
    input.cluster.noveltyScore >= 65 ||
    new Set(input.items.map((item) => item.sourceType)).size >= 3 ||
    includesAny(input.text, ["surge", "jump", "spike", "record", "unexpected", "breakout", "暴涨", "异常", "升温"])
  ) {
    signals.push("anomalyHeat");
    reasons.push("事件新颖度或来源扩散显示异常升温");
  }

  for (const rule of sensitiveSignalRules) {
    if (includesAny(input.text, rule.patterns)) {
      signals.push(rule.value);
      reasons.push(rule.reason);
    }
  }

  if (calculateCoverageGap(input.items).priceEvidenceMissing) {
    signals.push("priceDataPending");
    reasons.push("缺少价格证据，需验证市场是否已反映");
  }

  const taskSignals = input.scanTask?.rules.sensitiveSignals ?? [];
  const alignedSignals = taskSignals.filter((signal) => signals.includes(signal));
  return {
    signals: unique([...alignedSignals, ...signals, ...taskSignals.filter((signal) => signals.length === 0 && signal === "anomalyHeat")]).slice(0, 5),
    reasons: unique(reasons),
  };
}

function inferOpportunityTypes(input: {
  text: string;
  scanTask?: ScanTaskConfig;
}): { types: OpportunityType[]; reasons: string[] } {
  const types: OpportunityType[] = [];
  const reasons: string[] = [];

  for (const rule of opportunityTypeRules) {
    if (includesAny(input.text, rule.patterns)) {
      types.push(rule.value);
      reasons.push(rule.reason);
    }
  }

  const taskTypes = input.scanTask?.opportunityTypes ?? [];
  return {
    types: unique([...types, ...taskTypes]).slice(0, 4),
    reasons: unique(reasons),
  };
}

function inferImpactObjects(items: NormalizedRawItem[], text: string) {
  const entities = items.flatMap((item) => item.entities).filter((item) => item.length <= 16);
  const sectorRules: Array<[string, string[]]> = [
    ["能源链", ["oil", "gas", "lng", "energy", "原油", "能源"]],
    ["半导体链", ["chip", "semiconductor", "fab", "芯片", "半导体"]],
    ["利率敏感资产", ["rate", "yield", "treasury", "fed", "利率", "国债"]],
    ["美元与外汇", ["usd", "dollar", "currency", "汇率", "美元"]],
    ["AI 工具与算力", ["ai", "model", "data center", "gpu", "模型", "算力"]],
    ["内容与流量渠道", ["youtube", "search", "social", "traffic", "流量", "内容"]],
  ];
  const sectors = sectorRules
    .filter(([, patterns]) => includesAny(text, patterns))
    .map(([label]) => label);

  return unique([...entities, ...sectors]).slice(0, 6);
}

function transmissionFor(signals: SensitiveSignal[]) {
  if (signals.some((signal) => signal === "policyPivot" || signal === "regulatoryChange")) {
    return "政策或监管变化可能改变资金成本、合规门槛、补贴方向或行业供给。";
  }

  if (signals.includes("supplyDemandGap")) {
    return "供需缺口先影响价格、库存和订单，再传导到相关公司、替代方案和工具需求。";
  }

  if (signals.some((signal) => signal === "capitalExpenditure" || signal === "corporateAction")) {
    return "公司动作或资本开支会改变产业链订单、产能预期和竞争格局。";
  }

  if (signals.some((signal) => signal === "productLaunch" || signal === "userDemandShift")) {
    return "产品发布或需求变化可能形成新流量入口、工具服务需求或学习研究线索。";
  }

  return "事件热度变化需要通过一手来源、数据和价格行为确认真实影响。";
}

function outcomesFor(types: OpportunityType[]) {
  const outcomeByType: Record<OpportunityType, string> = {
    equityEtf: "观察相关公司、ETF 或产业链暴露是否出现验证信号。",
    commodity: "跟踪商品现货、期货、库存和供需数据是否同步变化。",
    cryptoAsset: "验证链上、监管和流动性数据是否支持该线索。",
    fxRates: "跟踪利率、汇率、债券收益率和宏观数据的联动。",
    startup: "拆解是否存在可做的新产品、服务或 B2B 工作流。",
    contentTraffic: "判断是否能形成内容选题、流量专题或受众教育需求。",
    toolService: "判断是否能形成工具、自动化或数据服务需求。",
    learningLead: "沉淀为专题学习、术语解释或持续跟踪问题。",
  };

  return unique(types.map((type) => outcomeByType[type])).slice(0, 4);
}

function evidenceGapFor(items: NormalizedRawItem[]): OpportunityEvidenceGap {
  const gap = calculateCoverageGap(items);
  const missingEvidence = gap.counterEvidenceMissing
    ? unique([...gap.missingEvidence, "counter"])
    : gap.missingEvidence;
  const missing = missingEvidence.length > 0 ? missingEvidence.join("、") : "无";

  return {
    presentEvidence: gap.presentEvidence,
    missingEvidence,
    missingSources: gap.missingSources,
    priceEvidenceMissing: gap.priceEvidenceMissing,
    counterEvidenceMissing: gap.counterEvidenceMissing,
    note: `已覆盖 ${gap.sourceDiversity} 类来源；缺失证据：${missing}。候选只代表待验证线索，不构成操作建议。`,
  };
}

function validationActionsFor(gap: OpportunityEvidenceGap, title: string): OpportunityValidationAction[] {
  const actions: OpportunityValidationAction[] = [];
  const reviewAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  if (gap.missingEvidence.includes("primary")) {
    actions.push({
      evidenceType: "primary",
      targetSources: ["SEC EDGAR", "公司 IR", "监管公告"],
      queryAction: `补充「${title}」的一手公告或监管文件。`,
      completionCriteria: "找到可引用的一手来源，或确认 V1 来源边界内暂无。",
      reviewAt,
    });
  }

  if (gap.missingEvidence.includes("data")) {
    actions.push({
      evidenceType: "data",
      targetSources: ["FRED", "行业统计", "公司数据"],
      queryAction: "补充宏观、行业或公司层面的可量化数据。",
      completionCriteria: "至少找到一个可复核数据点，或标记为 V2 数据源需求。",
      reviewAt,
    });
  }

  if (gap.priceEvidenceMissing) {
    actions.push({
      evidenceType: "price",
      targetSources: ["价格图表", "期货/汇率/收益率数据", "ETF 表现"],
      queryAction: "验证相关资产价格、利差或成交量是否已经反映该事件。",
      completionCriteria: "补充价格方向、时间窗口和是否已被市场消化的判断。",
      reviewAt,
    });
  }

  if (gap.counterEvidenceMissing) {
    actions.push({
      evidenceType: "counterEvidence",
      targetSources: ["反向关键词检索", "主流媒体", "官方澄清"],
      queryAction: "寻找能推翻或削弱该机会路径的反向证据。",
      completionCriteria: "至少记录一个反向证据条件，或说明未找到的搜索边界。",
      reviewAt,
    });
  }

  if (actions.length === 0) {
    actions.push({
      evidenceType: "manual",
      targetSources: ["人工复核"],
      queryAction: "人工复核价值路径和反证条件是否自洽。",
      completionCriteria: "确认是否保存、忽略或转成假设跟踪。",
      reviewAt,
    });
  }

  return actions.slice(0, 4);
}

function counterEvidenceFor(input: {
  gap: OpportunityEvidenceGap;
  cluster: DetectableCluster;
  sourceDiversity: number;
}): OpportunityCounterEvidence[] {
  const items: OpportunityCounterEvidence[] = [];

  if (input.gap.counterEvidenceMissing) {
    items.push({
      condition: "没有找到明确反向证据或官方澄清",
      evidenceNeeded: "用反向关键词搜索主流媒体、官方公告和数据源。",
      riskImpact: "medium",
    });
  }

  if (input.gap.priceEvidenceMissing) {
    items.push({
      condition: "价格、利差或成交量没有同步变化",
      evidenceNeeded: "补充相关资产或替代指标的价格行为。",
      riskImpact: "medium",
    });
  }

  if (input.sourceDiversity <= 1) {
    items.push({
      condition: "只有单一来源支持该线索",
      evidenceNeeded: "至少补充一个不同来源类型的独立证据。",
      riskImpact: "high",
    });
  }

  if (input.cluster.riskLevel === "high") {
    items.push({
      condition: "事件属于高风险或高不确定性场景",
      evidenceNeeded: "确认是否存在一次性冲击、误读或政策反转。",
      riskImpact: "high",
    });
  }

  return items.slice(0, 4);
}

function sourceTraceFor(items: NormalizedRawItem[]): OpportunitySourceTrace[] {
  return items
    .slice()
    .sort((left, right) => Date.parse(right.capturedAt) - Date.parse(left.capturedAt))
    .slice(0, 8)
    .map((item) => {
      const credibility = classifySourceCredibility(item);
      return {
        rawItemId: item.rawItemId,
        sourceType: item.sourceType,
        sourceClass: credibility.sourceClass,
        title: item.title,
        url: item.url,
        capturedAt: item.capturedAt,
      };
    });
}

function confidenceFor(gap: OpportunityEvidenceGap, cluster: DetectableCluster): Confidence {
  if (cluster.sourceCredibilityScore >= 72 && gap.presentEvidence.length >= 3 && !gap.missingEvidence.includes("primary")) {
    return "high";
  }

  if (gap.presentEvidence.length <= 1 || cluster.sourceCredibilityScore < 50) {
    return "low";
  }

  return "medium";
}

function impactWindowFor(cluster: DetectableCluster) {
  const labels: Record<string, string> = {
    now: "0-7 天",
    oneToThree: "1-3 个月",
    threeToTwelve: "3-12 个月",
    long: "12 个月以上",
  };

  return labels[cluster.cycle] ?? "待人工确认";
}

export function detectOpportunitySignals(input: {
  cluster: DetectableCluster;
  items: NormalizedRawItem[];
  scanTask?: ScanTaskConfig;
}): OpportunityDetection {
  const text = textFor(input.cluster, input.items);
  const signalResult = inferSensitiveSignals({
    cluster: input.cluster,
    items: input.items,
    text,
    scanTask: input.scanTask,
  });
  const typeResult = inferOpportunityTypes({ text, scanTask: input.scanTask });
  const sensitiveSignals: SensitiveSignal[] = signalResult.signals.length > 0 ? signalResult.signals : ["anomalyHeat"];
  const opportunityTypes: OpportunityType[] = typeResult.types.length > 0 ? typeResult.types : ["learningLead"];
  const impactObjects = inferImpactObjects(input.items, text);
  const finalImpactObjects = impactObjects.length > 0 ? impactObjects : ["待验证对象"];
  const evidenceGap = evidenceGapFor(input.items);
  const valuePath: OpportunityValuePath = {
    fromEvent: input.cluster.title,
    transmission: transmissionFor(sensitiveSignals),
    possibleOutcomes: outcomesFor(opportunityTypes),
    impactedObjects: finalImpactObjects,
    noTradeInstruction: true,
  };
  const sourceDiversity = new Set(input.items.map((item) => item.sourceType)).size;

  return {
    title: input.cluster.title,
    summary: input.cluster.summary ?? "由事件聚类自动生成的机会候选，需要补证后再进入假设跟踪。",
    sensitiveSignals,
    opportunityTypes,
    impactObjects: finalImpactObjects,
    valuePath,
    evidenceGap,
    nextValidationActions: validationActionsFor(evidenceGap, input.cluster.title),
    counterEvidence: counterEvidenceFor({ gap: evidenceGap, cluster: input.cluster, sourceDiversity }),
    sourceTrace: sourceTraceFor(input.items),
    confidence: confidenceFor(evidenceGap, input.cluster),
    sourceCount: input.items.length,
    impactWindow: impactWindowFor(input.cluster),
    reasons: unique([...signalResult.reasons, ...typeResult.reasons]).slice(0, 8),
  };
}
