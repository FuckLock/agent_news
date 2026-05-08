import { z } from "zod";
import { migrate } from "@/db/migrate";
import {
  getSourceCredential,
  logSourceRun,
} from "@/server/repositories/source-repository";
import {
  getSourceSettingsById,
  listSourceSettings,
  saveSourceSettings,
  updateSourceStatus,
} from "@/server/repositories/source-settings-repository";
import { validateSourceForTest } from "@/server/services/source-budget-service";
import {
  credentialKinds,
  emptySourceConfig,
  type SourceConfig,
} from "@/lib/source-types";

const listSchema = z.array(z.string().trim().min(1).max(240)).max(80);

const sourceConfigSchema = z.object({
  rssUrls: listSchema.default([]),
  keywords: listSchema.default([]),
  regions: listSchema.default([]),
  languages: listSchema.default([]),
  industries: listSchema.default([]),
  assetClasses: listSchema.default([]),
});

const saveSourceSchema = z.object({
  sourceId: z.string().min(1),
  enabled: z.boolean(),
  refreshFrequencyMinutes: z.number().int().min(0).max(10_080),
  dailyLimit: z.number().int().min(0).max(1_000_000),
  minimumRefreshIntervalMinutes: z.number().int().min(0).max(10_080),
  config: sourceConfigSchema.default(emptySourceConfig),
  credential: z
    .object({
      credentialKind: z.enum(credentialKinds),
      plaintext: z.string().max(2_000).optional(),
    })
    .optional(),
});

function normalizeConfig(config: SourceConfig): SourceConfig {
  return {
    rssUrls: config.rssUrls,
    keywords: config.keywords,
    regions: config.regions,
    languages: config.languages,
    industries: config.industries,
    assetClasses: config.assetClasses,
  };
}

export async function listSourceSettingsAction() {
  "use server";

  migrate();
  return listSourceSettings();
}

export async function saveSourceSettingsAction(payload: unknown) {
  "use server";

  migrate();
  const parsed = saveSourceSchema.parse(payload);
  return saveSourceSettings({
    ...parsed,
    config: normalizeConfig(parsed.config),
  });
}

export async function testSourceAction(sourceId: string) {
  "use server";

  migrate();
  const source = await getSourceSettingsById(sourceId);

  if (!source) {
    throw new Error("Source not found.");
  }

  const credentialKind = source.credential?.credentialKind;
  const credential = credentialKind
    ? await getSourceCredential(source.id, credentialKind)
    : undefined;
  const result = validateSourceForTest(source, credential?.plaintext);
  const now = new Date().toISOString();

  await logSourceRun({
    sourceId: source.id,
    status: result.runStatus,
    startedAt: now,
    finishedAt: new Date().toISOString(),
    failureReason: result.ok ? undefined : result.message,
    metadataJson: JSON.stringify({ testMode: "configuration" }),
  });

  const updatedSource = await updateSourceStatus({
    sourceId: source.id,
    status: result.status,
    failureReason: result.ok ? undefined : result.message,
  });

  return {
    result,
    source: updatedSource,
  };
}
