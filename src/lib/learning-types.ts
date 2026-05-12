export type LearningNoteView = {
  id: string;
  term: string;
  title: string;
  explanation: string;
  sourceType: string;
  eventClusterId?: string | null;
  insightCardId?: string | null;
  hypothesisId?: string | null;
  opportunityCandidateId?: string | null;
  validationTaskId?: string | null;
  riskTips: string[];
  examples: string[];
  createdAt: string;
  updatedAt: string;
};

export type TermExplanation = {
  term: string;
  title: string;
  summary: string;
  investingBasics: string[];
  examples: string[];
  riskTips: string[];
};
