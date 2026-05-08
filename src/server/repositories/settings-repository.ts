import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { appSettings } from "@/db/schema";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto/secret-store";

type SettingValue = boolean | number | string | null | SettingValue[] | {
  [key: string]: SettingValue;
};

function valueType(value: SettingValue) {
  if (value === null) {
    return "null";
  }

  if (Array.isArray(value)) {
    return "array";
  }

  return typeof value;
}

export async function setSetting(key: string, value: SettingValue) {
  await db
    .insert(appSettings)
    .values({
      id: randomUUID(),
      key,
      valueJson: JSON.stringify(value),
      valueType: valueType(value),
      encrypted: false,
    })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: {
        valueJson: JSON.stringify(value),
        valueType: valueType(value),
        encrypted: false,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    });
}

export async function getSetting<T extends SettingValue>(key: string) {
  const row = await db.query.appSettings.findFirst({
    where: eq(appSettings.key, key),
  });

  if (!row || row.encrypted) {
    return undefined;
  }

  return JSON.parse(row.valueJson) as T;
}

export async function setEncryptedSetting(key: string, plaintext: string) {
  const encryptedValue = encryptSecret(plaintext);

  await db
    .insert(appSettings)
    .values({
      id: randomUUID(),
      key,
      valueJson: JSON.stringify({
        encryptedValue,
        maskedValue: maskSecret(plaintext),
      }),
      valueType: "secret",
      encrypted: true,
    })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: {
        valueJson: JSON.stringify({
          encryptedValue,
          maskedValue: maskSecret(plaintext),
        }),
        valueType: "secret",
        encrypted: true,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    });
}

export async function getEncryptedSetting(key: string) {
  const row = await db.query.appSettings.findFirst({
    where: eq(appSettings.key, key),
  });

  if (!row || !row.encrypted) {
    return undefined;
  }

  const parsed = JSON.parse(row.valueJson) as {
    encryptedValue: string;
    maskedValue: string;
  };

  return {
    maskedValue: parsed.maskedValue,
    plaintext: decryptSecret(parsed.encryptedValue),
  };
}
