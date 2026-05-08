import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";

const DEFAULT_DATABASE_PATH = join(
  process.cwd(),
  ".data",
  "global-alpha-radar.sqlite",
);

let sqliteClient: Database.Database | undefined;

export function getDatabasePath() {
  const configuredPath = process.env.DATABASE_URL;

  if (!configuredPath) {
    return DEFAULT_DATABASE_PATH;
  }

  if (configuredPath.startsWith("file:")) {
    return configuredPath.slice("file:".length);
  }

  return configuredPath;
}

export function getSqliteClient() {
  if (sqliteClient) {
    return sqliteClient;
  }

  const databasePath = getDatabasePath();
  mkdirSync(dirname(databasePath), { recursive: true });

  sqliteClient = new Database(databasePath);
  sqliteClient.pragma("journal_mode = WAL");
  sqliteClient.pragma("foreign_keys = ON");

  return sqliteClient;
}

export const db = drizzle(getSqliteClient(), { schema });
