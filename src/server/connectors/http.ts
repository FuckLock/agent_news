export async function fetchJson(url: URL, init?: RequestInit) {
  const response = await fetchWithTimeout(url, init);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json() as Promise<unknown>;
}

export async function fetchText(url: URL, init?: RequestInit) {
  const response = await fetchWithTimeout(url, init);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.text();
}

async function fetchWithTimeout(url: URL, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function asString(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

export function asArray(value: unknown) {
  return Array.isArray(value) ? value : [];
}
