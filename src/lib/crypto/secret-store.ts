import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { hostname, userInfo } from "node:os";

const VERSION = "v1";
const IV_BYTES = 12;

function assertServerRuntime() {
  if (typeof window !== "undefined") {
    throw new Error("Secret store is server-only and cannot run in the browser.");
  }
}

function base64UrlEncode(value: Buffer) {
  return value.toString("base64url");
}

function base64UrlDecode(value: string) {
  return Buffer.from(value, "base64url");
}

function resolveSecretMaterial() {
  if (process.env.GAR_SECRET_KEY) {
    return process.env.GAR_SECRET_KEY;
  }

  return [
    "global-alpha-radar-local-dev",
    hostname(),
    userInfo().username,
    process.cwd(),
  ].join(":");
}

function getEncryptionKey() {
  return createHash("sha256").update(resolveSecretMaterial()).digest();
}

export function encryptSecret(plaintext: string) {
  assertServerRuntime();

  if (!plaintext) {
    throw new Error("Cannot encrypt an empty secret.");
  }

  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    VERSION,
    base64UrlEncode(iv),
    base64UrlEncode(authTag),
    base64UrlEncode(ciphertext),
  ].join(":");
}

export function decryptSecret(encryptedValue: string) {
  assertServerRuntime();

  const [version, encodedIv, encodedTag, encodedCiphertext] =
    encryptedValue.split(":");

  if (version !== VERSION || !encodedIv || !encodedTag || !encodedCiphertext) {
    throw new Error("Unsupported encrypted secret format.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    base64UrlDecode(encodedIv),
  );
  decipher.setAuthTag(base64UrlDecode(encodedTag));

  return Buffer.concat([
    decipher.update(base64UrlDecode(encodedCiphertext)),
    decipher.final(),
  ]).toString("utf8");
}

export function maskSecret(value: string) {
  if (value.length <= 4) {
    return "••••";
  }

  return `••••${value.slice(-4)}`;
}
