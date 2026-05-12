import { cpSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import process from "node:process";

const standaloneDir = join(process.cwd(), ".next", "standalone");
const staticDir = join(process.cwd(), ".next", "static");
const standaloneStaticDir = join(standaloneDir, ".next", "static");
const serverFile = join(standaloneDir, "server.js");
const localRoot = process.cwd().replaceAll("\\", "/");
const localRootPattern = new RegExp(localRoot.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

const forbiddenNames = [
  /^\.env/,
  /^credentials/,
  /\.db$/,
  /\.db-shm$/,
  /\.db-wal$/,
  /\.key$/,
  /\.pem$/,
  /\.sqlite$/,
  /\.sqlite-shm$/,
  /\.sqlite-wal$/,
  /^\.forge-data$/,
  /^workspaces$/,
];

const forbiddenContent = [
  localRootPattern,
  /sk-ant-/,
  /sk-proj-/,
  /(^|[^.])\bpassword\s*=\s*['"]/i,
];

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return walk(path);
    }
    return entry.isFile() ? [path] : [];
  });
}

function assertStandaloneReady() {
  if (!existsSync(standaloneDir) || !existsSync(serverFile)) {
    throw new Error("Missing .next/standalone. Run next build first.");
  }
}

function copyStaticAssets() {
  if (existsSync(staticDir)) {
    cpSync(staticDir, standaloneStaticDir, { force: true, recursive: true });
  }
}

function sanitizeServerConfig() {
  const current = readFileSync(serverFile, "utf8");
  writeFileSync(serverFile, current.replaceAll(localRoot, "/app/global-alpha-radar"));
}

function sanitizeTextArtifacts() {
  for (const file of walk(standaloneDir)) {
    if (statSync(file).size > 5_000_000) {
      continue;
    }
    const text = readFileSync(file, "utf8");
    if (text.includes(localRoot)) {
      writeFileSync(file, text.replaceAll(localRoot, "/app/global-alpha-radar"));
    }
  }
}

function auditReleaseArtifact() {
  const files = walk(standaloneDir);
  const badNames = files.filter((file) => forbiddenNames.some((pattern) => pattern.test(basename(file))));
  if (badNames.length > 0) {
    throw new Error(`Forbidden release files:\n${badNames.join("\n")}`);
  }

  const badContent = files.flatMap((file) => {
    if (statSync(file).size > 5_000_000) {
      return [];
    }
    const text = readFileSync(file, "utf8");
    return forbiddenContent.some((pattern) => pattern.test(text)) ? [file] : [];
  });
  if (badContent.length > 0) {
    throw new Error(`Forbidden release content:\n${badContent.join("\n")}`);
  }
}

assertStandaloneReady();
copyStaticAssets();
sanitizeServerConfig();
sanitizeTextArtifacts();
auditReleaseArtifact();

console.log("Prepared sanitized standalone release at .next/standalone");
