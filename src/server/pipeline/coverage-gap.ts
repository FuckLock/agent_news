import type {
  EvidenceType,
  NormalizedRawItem,
} from "@/server/pipeline/normalize-raw-item";

const REQUIRED_EVIDENCE: EvidenceType[] = ["news", "primary", "data", "price"];

export type CoverageGap = {
  presentEvidence: EvidenceType[];
  missingEvidence: EvidenceType[];
  coveredSources: string[];
  missingSources: string[];
  sourceDiversity: number;
  priceEvidenceMissing: boolean;
  counterEvidenceMissing: boolean;
};

export function calculateCoverageGap(items: NormalizedRawItem[]): CoverageGap {
  const presentEvidence = [...new Set(items.map((item) => item.evidenceType))];
  const coveredSources = [...new Set(items.map((item) => item.sourceType))];
  const missingEvidence = REQUIRED_EVIDENCE.filter(
    (evidence) => !presentEvidence.includes(evidence),
  );
  const missingSources = ["gdelt", "rss", "youtube", "sec_edgar", "fred", "manual"].filter(
    (source) => !coveredSources.includes(source),
  );

  return {
    presentEvidence,
    missingEvidence,
    coveredSources,
    missingSources,
    sourceDiversity: coveredSources.length,
    priceEvidenceMissing: missingEvidence.includes("price"),
    counterEvidenceMissing: !presentEvidence.includes("counter"),
  };
}

export function evidenceCompletenessScore(gap: CoverageGap) {
  const presentWeight = gap.presentEvidence.length / REQUIRED_EVIDENCE.length;
  const diversityWeight = Math.min(1, gap.sourceDiversity / 4);
  return Math.round((presentWeight * 0.7 + diversityWeight * 0.3) * 100);
}
