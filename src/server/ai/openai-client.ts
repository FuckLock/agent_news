type StructuredResponseInput = {
  instructions: string;
  jsonSchema: object;
  maxOutputTokens?: number;
  prompt: string;
  schemaName: string;
};

type OpenAiErrorPayload = {
  error?: {
    message?: string;
  };
};

const responsesEndpoint = "https://api.openai.com/v1/responses";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function extractOutputText(payload: unknown) {
  if (!isRecord(payload)) {
    return undefined;
  }

  if (typeof payload.output_text === "string") {
    return payload.output_text;
  }

  const output = payload.output;
  if (!Array.isArray(output)) {
    return undefined;
  }

  for (const item of output) {
    if (!isRecord(item) || !Array.isArray(item.content)) {
      continue;
    }

    for (const content of item.content) {
      if (isRecord(content) && typeof content.text === "string") {
        return content.text;
      }
    }
  }

  return undefined;
}

export function getOpenAiConfigStatus() {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

  return {
    configured: Boolean(apiKey),
    model,
  };
}

export async function createStructuredResponse(input: StructuredResponseInput) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const response = await fetch(responsesEndpoint, {
    body: JSON.stringify({
      input: input.prompt,
      instructions: input.instructions,
      max_output_tokens: input.maxOutputTokens ?? 1800,
      model,
      store: false,
      text: {
        format: {
          name: input.schemaName,
          schema: input.jsonSchema,
          strict: true,
          type: "json_schema",
        },
      },
    }),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    method: "POST",
  });

  const payload: unknown = await response.json();
  if (!response.ok) {
    const errorPayload = payload as OpenAiErrorPayload;
    throw new Error(errorPayload.error?.message ?? "OpenAI response failed.");
  }

  const text = extractOutputText(payload);
  if (!text) {
    throw new Error("OpenAI response did not include output text.");
  }

  return {
    model,
    text,
  };
}
