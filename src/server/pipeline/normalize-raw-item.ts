import type { rawItems } from "@/db/schema";

type RawItemRow = typeof rawItems.$inferSelect;

export type EvidenceType = "news" | "primary" | "data" | "price" | "counter";

export type NormalizedRawItem = {
  rawItemId: string;
  sourceType: string;
  title: string;
  summary?: string | null;
  url?: string | null;
  canonicalUrl?: string;
  publishedAt?: string | null;
  capturedAt: string;
  language?: string | null;
  region?: string | null;
  mediaType: string;
  evidenceType: EvidenceType;
  sourceHost?: string;
  terms: string[];
  entities: string[];
};

const STOP_WORDS = new Set([
  "about",
  "after",
  "and",
  "are",
  "from",
  "into",
  "the",
  "with",
  "this",
  "that",
  "will",
  "for",
  "has",
  "have",
  "its",
  "more",
  "new",
  "says",
  "update",
]);

function normalizeUrl(value?: string | null) {
  if (!value) {
    return undefined;
  }

  try {
    const url = new URL(value);
    for (const key of [...url.searchParams.keys()]) {
      if (key.startsWith("utm_") || key === "fbclid" || key === "gclid") {
        url.searchParams.delete(key);
      }
    }
    url.hash = "";
    return url.toString();
  } catch {
    return value;
  }
}

function hostFrom(value?: string) {
  if (!value) {
    return undefined;
  }

  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}

function words(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function entitiesFrom(value: string) {
  const tickerLike = value.match(/\b[A-Z]{2,5}\b/g) ?? [];
  const cikLike = value.match(/\bCIK\d{6,10}\b/gi) ?? [];
  const chineseTerms = value.match(/[\u4e00-\u9fa5]{2,8}/g) ?? [];

  return [...new Set([...tickerLike, ...cikLike, ...chineseTerms].slice(0, 12))];
}

function evidenceTypeFor(item: RawItemRow): EvidenceType {
  if (item.sourceType === "sec_edgar" || item.mediaType === "filing") {
    return "primary";
  }

  if (item.sourceType === "fred" || item.mediaType === "data") {
    return "data";
  }

  return "news";
}

export function normalizeRawItem(item: RawItemRow): NormalizedRawItem {
  const canonicalUrl = normalizeUrl(item.url);
  const combinedText = [item.title, item.summary ?? "", item.sourceType].join(" ");

  return {
    rawItemId: item.id,
    sourceType: item.sourceType,
    title: item.title.trim(),
    summary: item.summary,
    url: item.url,
    canonicalUrl,
    publishedAt: item.publishedAt,
    capturedAt: item.capturedAt,
    language: item.language,
    region: item.region,
    mediaType: item.mediaType,
    evidenceType: evidenceTypeFor(item),
    sourceHost: hostFrom(canonicalUrl),
    terms: [...new Set(words(combinedText))].slice(0, 24),
    entities: entitiesFrom(combinedText),
  };
}

export function similarity(left: NormalizedRawItem, right: NormalizedRawItem) {
  if (left.canonicalUrl && left.canonicalUrl === right.canonicalUrl) {
    return 1;
  }

  const leftTerms = new Set(left.terms);
  const rightTerms = new Set(right.terms);
  const overlap = [...leftTerms].filter((term) => rightTerms.has(term)).length;
  const union = new Set([...leftTerms, ...rightTerms]).size || 1;
  const entityBonus = left.entities.some((entity) => right.entities.includes(entity)) ? 0.2 : 0;

  return overlap / union + entityBonus;
}
