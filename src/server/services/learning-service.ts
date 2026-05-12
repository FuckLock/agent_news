import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { learningNotes } from "@/db/schema";
import type { LearningNoteView, TermExplanation } from "@/lib/learning-types";

type LearningNoteRow = typeof learningNotes.$inferSelect;

const topicPatterns: Array<{
  basics: string[];
  examples: string[];
  pattern: RegExp;
  risks: string[];
  summary: string;
}> = [
  {
    pattern: /inflation|cpi|pce|通胀|物价/i,
    summary: "通胀描述一篮子商品和服务价格上升的速度，是利率、消费和估值判断的重要背景。",
    basics: ["通胀上行通常会压缩实际购买力。", "央行可能通过更高利率压制通胀。"],
    examples: ["能源价格上涨推高 CPI。", "核心 PCE 放缓可能缓解加息预期。"],
    risks: ["单月数据可能受季节和基数影响。", "新闻中的通胀叙事可能已被资产价格提前消化。"],
  },
  {
    pattern: /rate|yield|treasury|fed|fomc|利率|美债|收益率/i,
    summary: "利率和收益率影响资金成本、折现率和风险偏好，是跨资产研究中的核心变量。",
    basics: ["收益率上行通常提高长期资产的折现压力。", "短端利率更受央行政策预期影响。"],
    examples: ["10 年期美债收益率上行压制成长股估值。", "收益率曲线倒挂常被用作增长压力信号。"],
    risks: ["利率变化的影响取决于增长和通胀组合。", "不要把单一利率指标当成买卖信号。"],
  },
  {
    pattern: /oil|energy|opec|wti|brent|能源|原油|天然气/i,
    summary: "能源价格连接供给、通胀、企业成本和地缘政治，是商品和宏观线索的高频变量。",
    basics: ["供给收缩可能推高油价和通胀预期。", "需求走弱也可能抵消供给端利好。"],
    examples: ["OPEC 减产消息影响 WTI。", "航运受阻可能提高能源运输成本。"],
    risks: ["商品价格波动大，新闻确认后可能已定价。", "需要结合库存、期货曲线和官方公告验证。"],
  },
  {
    pattern: /etf|fund|指数基金/i,
    summary: "ETF 是跟踪一篮子资产的交易型基金，常用于观察行业、主题或资产类别资金偏好。",
    basics: ["ETF 价格通常跟随底层资产组合。", "成交量和资金流可辅助判断关注度。"],
    examples: ["能源 ETF 可观察油气行业风险偏好。", "债券 ETF 可观察利率预期变化。"],
    risks: ["ETF 持仓、费用和流动性差异会影响表现。", "主题 ETF 可能高度集中，波动不低。"],
  },
];

function parseArray(value: string) {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function toView(row: LearningNoteRow): LearningNoteView {
  return {
    id: row.id,
    term: row.term,
    title: row.title,
    explanation: row.explanation,
    sourceType: row.sourceType,
    eventClusterId: row.eventClusterId,
    insightCardId: row.insightCardId,
    hypothesisId: row.hypothesisId,
    opportunityCandidateId: row.opportunityCandidateId,
    validationTaskId: row.validationTaskId,
    riskTips: parseArray(row.riskTipsJson),
    examples: parseArray(row.examplesJson),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function explainTerm(term: string): TermExplanation {
  const normalized = term.trim();
  const matched = topicPatterns.find((topic) => topic.pattern.test(normalized));
  const fallback = {
    summary: `${normalized} 是当前研究线索中的关键概念，需要先确认定义、影响路径和可验证证据。`,
    basics: ["先区分事实、推断和假设。", "再确认它影响的是需求、供给、成本、政策还是估值。"],
    examples: ["把概念关联到一个具体事件。", "记录后续要验证的数据或官方来源。"],
    risks: ["概念解释不能替代一手资料。", "不要把相关性直接当作因果关系。"],
  };
  const topic = matched ?? fallback;

  return {
    term: normalized,
    title: `${normalized}：投资研究入门解释`,
    summary: topic.summary,
    investingBasics: topic.basics,
    examples: topic.examples,
    riskTips: topic.risks,
  };
}

export async function listLearningNotes(limit = 50) {
  const rows = await db.select().from(learningNotes).orderBy(desc(learningNotes.createdAt)).limit(limit);
  return rows.map(toView);
}

export async function createLearningNote(input: {
  eventClusterId?: string;
  explanation?: string;
  hypothesisId?: string;
  insightCardId?: string;
  opportunityCandidateId?: string;
  sourceType?: string;
  term: string;
  validationTaskId?: string;
}) {
  const explanation = explainTerm(input.term);
  const id = randomUUID();
  await db.insert(learningNotes).values({
    id,
    term: explanation.term,
    title: explanation.title,
    explanation: input.explanation?.trim() || explanation.summary,
    sourceType: input.sourceType ?? "manual",
    eventClusterId: input.eventClusterId,
    insightCardId: input.insightCardId,
    hypothesisId: input.hypothesisId,
    opportunityCandidateId: input.opportunityCandidateId,
    validationTaskId: input.validationTaskId,
    riskTipsJson: JSON.stringify(explanation.riskTips),
    examplesJson: JSON.stringify(explanation.examples),
  });
  const row = await db.query.learningNotes.findFirst({ where: eq(learningNotes.id, id) });
  if (!row) {
    throw new Error("Learning note create failed.");
  }
  return toView(row);
}
