import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { getSqliteClient } from "@/db/client";
import { migrate } from "@/db/migrate";
import { sources } from "@/db/schema";
import {
  getSourceCredential,
  upsertSource,
  upsertSourceCredential,
} from "@/server/repositories/source-repository";

export async function runDatabaseSelfTest() {
  migrate();

  const connectorType = `phase2_self_test_${randomUUID()}`;
  const plaintext = `test-secret-${randomUUID()}`;
  const source = await upsertSource({
    connectorType,
    name: "Phase 2 Self Test",
    enabled: false,
    status: "unconfigured",
  });

  if (!source) {
    throw new Error("Self-test source was not created.");
  }

  await upsertSourceCredential({
    sourceId: source.id,
    credentialKind: "api_key",
    plaintext,
  });

  const credential = await getSourceCredential(source.id, "api_key");

  if (!credential || credential.plaintext !== plaintext) {
    throw new Error("Encrypted credential round-trip failed.");
  }

  if (credential.maskedValue.includes(plaintext)) {
    throw new Error("Masked credential leaked plaintext.");
  }

  getSqliteClient()
    .prepare("DELETE FROM source_credentials WHERE source_id = ?")
    .run(source.id);
  getSqliteClient().prepare("DELETE FROM sources WHERE id = ?").run(source.id);

  const leakedRows = await getSqliteClient()
    .prepare("SELECT COUNT(*) AS count FROM source_credentials WHERE encrypted_value = ?")
    .get(plaintext) as { count: number };

  if (leakedRows.count > 0) {
    throw new Error("Plaintext credential was stored in source_credentials.");
  }

  const deletedSource = await dbSourceExists(source.id);
  return {
    databaseReady: true,
    encryptedCredentialRoundTrip: true,
    plaintextNotPersisted: leakedRows.count === 0,
    cleanupComplete: !deletedSource,
  };
}

async function dbSourceExists(sourceId: string) {
  const row = await db.query.sources.findFirst({
    where: eq(sources.id, sourceId),
  });
  return Boolean(row);
}

if (process.argv[1]?.endsWith("self-test.ts")) {
  runDatabaseSelfTest()
    .then((result) => {
      console.log(JSON.stringify(result, null, 2));
    })
    .catch((error: unknown) => {
      console.error(error);
      process.exit(1);
    });
}
