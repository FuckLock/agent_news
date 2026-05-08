import type {
  ConnectorStatus,
  ConnectorType,
  CredentialKind,
  SourceSettings,
} from "@/lib/source-types";

export type CollectedRawItem = {
  id?: string;
  sourceType: string;
  title: string;
  url?: string;
  summary?: string;
  publishedAt?: string;
  language?: string;
  region?: string;
  mediaType: "article" | "video" | "filing" | "data" | "manual";
  rawMetadata?: Record<string, unknown>;
  manualStatus?: string;
};

export type ConnectorCredentials = Partial<Record<CredentialKind, string>>;

export type ConnectorRunContext = {
  source: SourceSettings;
  credentials: ConnectorCredentials;
  maxItems: number;
};

export type ConnectorRunResult = {
  status: ConnectorStatus;
  items: CollectedRawItem[];
  itemsFound: number;
  budgetUnitsUsed: number;
  failureReason?: string;
  metadata?: Record<string, unknown>;
};

export type SourceConnector = {
  connectorType: ConnectorType;
  collect: (context: ConnectorRunContext) => Promise<ConnectorRunResult>;
};

export function emptyConnectorResult(metadata?: Record<string, unknown>): ConnectorRunResult {
  return {
    status: "normal",
    items: [],
    itemsFound: 0,
    budgetUnitsUsed: 0,
    metadata,
  };
}
