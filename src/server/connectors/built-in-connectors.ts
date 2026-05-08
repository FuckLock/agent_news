import { XMLParser } from "fast-xml-parser";
import { listFredSeries } from "@/server/repositories/source-repository";
import { asArray, asRecord, asString, fetchJson, fetchText } from "@/server/connectors/http";
import {
  emptyConnectorResult,
  type CollectedRawItem,
  type ConnectorRunContext,
  type ConnectorRunResult,
  type SourceConnector,
} from "@/server/connectors/types";
import type { ConnectorType } from "@/lib/source-types";

const parser = new XMLParser({
  attributeNamePrefix: "@",
  ignoreAttributes: false,
  textNodeName: "#text",
});

function text(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value.trim();
  }

  const record = asRecord(value);
  return asString(record?.["#text"])?.trim();
}

function atomLink(value: unknown) {
  const link = asArray(value)[0] ?? value;
  const record = asRecord(link);
  return text(link) ?? asString(record?.["@href"]);
}

function queryFrom(context: ConnectorRunContext) {
  return context.source.config.keywords.slice(0, 8).join(" OR ") || "markets";
}

async function collectGdelt(context: ConnectorRunContext): Promise<ConnectorRunResult> {
  const url = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
  url.searchParams.set("query", queryFrom(context));
  url.searchParams.set("mode", "artlist");
  url.searchParams.set("format", "json");
  url.searchParams.set("maxrecords", String(context.maxItems));

  const payload = asRecord(await fetchJson(url));
  const articles = asArray(payload?.articles).slice(0, context.maxItems);
  const items = articles.flatMap((article): CollectedRawItem[] => {
    const row = asRecord(article);
    const title = text(row?.title);
    const articleUrl = asString(row?.url);

    return title
      ? [{
          sourceType: "gdelt",
          title,
          url: articleUrl,
          publishedAt: asString(row?.seendate),
          language: asString(row?.language),
          region: asString(row?.sourceCountry),
          mediaType: "article",
          rawMetadata: row,
        }]
      : [];
  });

  return { status: "normal", items, itemsFound: items.length, budgetUnitsUsed: 1 };
}

async function collectRss(context: ConnectorRunContext): Promise<ConnectorRunResult> {
  const urls = context.source.config.rssUrls.slice(0, 8);
  if (urls.length === 0) {
    return { ...emptyConnectorResult(), status: "unconfigured", failureReason: "RSS URL 未配置。" };
  }

  const items: CollectedRawItem[] = [];
  const failures: string[] = [];

  for (const rssUrl of urls) {
    try {
      const url = new URL(rssUrl);
      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("RSS URL 必须使用 http 或 https。");
      }

      const feed = asRecord(parser.parse(await fetchText(url)));
      const channel = asRecord(asRecord(feed?.rss)?.channel);
      const entries = asArray(channel?.item ?? asRecord(feed?.feed)?.entry);

      for (const entry of entries.slice(0, context.maxItems)) {
        const record = asRecord(entry);
        const title = text(record?.title);
        if (title) {
          items.push({
            sourceType: "rss",
            title,
            url: atomLink(record?.link),
            summary: text(record?.description ?? record?.summary),
            publishedAt: text(record?.pubDate ?? record?.updated ?? record?.published),
            mediaType: "article",
            rawMetadata: { rssUrl, entry: record },
          });
        }
      }
    } catch (error: unknown) {
      failures.push(`${rssUrl}: ${error instanceof Error ? error.message : "解析失败"}`);
    }
  }

  return {
    status: failures.length > 0 ? "degraded" : "normal",
    items: items.slice(0, context.maxItems),
    itemsFound: items.length,
    budgetUnitsUsed: urls.length,
    failureReason: failures[0],
  };
}

async function collectYoutube(context: ConnectorRunContext): Promise<ConnectorRunResult> {
  const apiKey = context.credentials.api_key;
  if (!apiKey) {
    return { ...emptyConnectorResult(), status: "failed", failureReason: "YouTube API Key 未配置。" };
  }

  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("maxResults", String(Math.min(10, context.maxItems)));
  url.searchParams.set("q", context.source.config.keywords.join("|") || "markets");
  url.searchParams.set("key", apiKey);

  const payload = asRecord(await fetchJson(url));
  const items = asArray(payload?.items).flatMap((item): CollectedRawItem[] => {
    const row = asRecord(item);
    const id = asRecord(row?.id);
    const snippet = asRecord(row?.snippet);
    const videoId = asString(id?.videoId);
    const title = text(snippet?.title);

    return title
      ? [{
          sourceType: "youtube",
          title,
          url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : undefined,
          summary: text(snippet?.description),
          publishedAt: asString(snippet?.publishedAt),
          mediaType: "video",
          rawMetadata: { id, snippet },
        }]
      : [];
  });

  return { status: "normal", items, itemsFound: items.length, budgetUnitsUsed: 100 };
}

function resolveCik(context: ConnectorRunContext) {
  return context.source.config.keywords
    .map((keyword) => keyword.trim().match(/^(?:CIK)?0*(\d{6,10})$/i)?.[1])
    .find(Boolean)
    ?.padStart(10, "0");
}

async function collectSec(context: ConnectorRunContext): Promise<ConnectorRunResult> {
  const userAgent = context.credentials.user_agent;
  const cik = resolveCik(context);
  if (!userAgent) {
    return { ...emptyConnectorResult(), status: "failed", failureReason: "SEC User-Agent 未配置。" };
  }
  if (!cik) {
    return { ...emptyConnectorResult(), status: "degraded", failureReason: "SEC 需要在关键词中配置 CIK。" };
  }

  const submissionsUrl = new URL(`https://data.sec.gov/submissions/CIK${cik}.json`);
  const payload = asRecord(await fetchJson(submissionsUrl, { headers: { "User-Agent": userAgent } }));
  const recent = asRecord(asRecord(payload?.filings)?.recent);
  const forms = asArray(recent?.form);
  const accessionNumbers = asArray(recent?.accessionNumber);
  const filingDates = asArray(recent?.filingDate);
  const primaryDocuments = asArray(recent?.primaryDocument);
  const companyName = asString(payload?.name) ?? `CIK ${cik}`;
  const items: CollectedRawItem[] = [];

  for (let index = 0; index < Math.min(forms.length, context.maxItems); index += 1) {
    const form = asString(forms[index]);
    const accessionNumber = asString(accessionNumbers[index]);
    if (form && accessionNumber) {
      const accession = accessionNumber.replaceAll("-", "");
      const document = asString(primaryDocuments[index]);
      items.push({
        sourceType: "sec_edgar",
        title: `${companyName} ${form} filing`,
        url: document
          ? `https://www.sec.gov/Archives/edgar/data/${Number(cik)}/${accession}/${document}`
          : undefined,
        publishedAt: asString(filingDates[index]),
        mediaType: "filing",
        rawMetadata: { cik, form, accessionNumber },
      });
    }
  }

  return { status: "normal", items, itemsFound: items.length, budgetUnitsUsed: 1 };
}

async function collectFred(context: ConnectorRunContext): Promise<ConnectorRunResult> {
  const apiKey = context.credentials.api_key;
  if (!apiKey) {
    return { ...emptyConnectorResult(), status: "failed", failureReason: "FRED API Key 未配置。" };
  }

  const series = (await listFredSeries()).filter((item) => item.enabled).slice(0, 5);
  const items: CollectedRawItem[] = [];
  for (const row of series) {
    const url = new URL("https://api.stlouisfed.org/fred/series/observations");
    url.searchParams.set("series_id", row.seriesId);
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("file_type", "json");
    url.searchParams.set("sort_order", "desc");
    url.searchParams.set("limit", "1");
    const observation = asRecord(asArray(asRecord(await fetchJson(url))?.observations)[0]);
    items.push({
      sourceType: "fred",
      title: `${row.seriesId}: ${row.name}`,
      summary: `最新值：${text(observation?.value) ?? "N/A"}`,
      publishedAt: text(observation?.date),
      mediaType: "data",
      rawMetadata: { seriesId: row.seriesId, observation },
    });
  }

  return { status: "normal", items, itemsFound: items.length, budgetUnitsUsed: series.length };
}

const manualConnector: SourceConnector = {
  connectorType: "manual",
  collect: async () => emptyConnectorResult({ note: "Manual links are saved on entry." }),
};

export const builtInConnectors: Record<ConnectorType, SourceConnector> = {
  gdelt: { connectorType: "gdelt", collect: collectGdelt },
  rss: { connectorType: "rss", collect: collectRss },
  manual: manualConnector,
  youtube: { connectorType: "youtube", collect: collectYoutube },
  sec_edgar: { connectorType: "sec_edgar", collect: collectSec },
  fred: { connectorType: "fred", collect: collectFred },
};
