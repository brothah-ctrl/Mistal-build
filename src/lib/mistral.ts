import { normalizeManifest, SiteManifest } from "@/types/manifest";

const MISTRAL_BASE_URL = "https://api.mistral.ai/v1";

export const DEFAULT_MISTRAL_MODEL = "mistral-large-latest";

export function getMistralApiKey(): string | null {
  const key = process.env.MISTRAL_API_KEY;
  return key && key.trim().length > 0 ? key.trim() : null;
}

export function getMistralModel(): string {
  const model = process.env.MISTRAL_MODEL;
  return model && model.trim().length > 0 ? model.trim() : DEFAULT_MISTRAL_MODEL;
}

export interface MistralMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export class MistralError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "MistralError";
    this.status = status;
  }
}

interface ChatChoiceMessage {
  content?: string | null;
}

interface ChatCompletionResponse {
  choices?: Array<{ message?: ChatChoiceMessage }>;
}

interface MistralStreamChunk {
  choices?: Array<{ delta?: { content?: string | null } }>;
}

async function mistralFetch(path: string, init: RequestInit): Promise<Response> {
  const apiKey = getMistralApiKey();
  if (!apiKey) {
    throw new MistralError("MISTRAL_API_KEY is not configured on the server.", 503);
  }
  let response: Response;
  try {
    response = await fetch(`${MISTRAL_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new MistralError("Failed to reach the Mistral API.", 502);
  }
  return response;
}

export async function mistralChat(
  messages: MistralMessage[],
  options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
  const response = await mistralFetch("/chat/completions", {
    method: "POST",
    body: JSON.stringify({
      model: getMistralModel(),
      messages,
      temperature: options?.temperature ?? 0.4,
      max_tokens: options?.maxTokens ?? 4096,
    }),
  });

  if (!response.ok) {
    throw new MistralError(
      `Mistral API error (${response.status}).`,
      response.status === 429 ? 429 : 502
    );
  }

  const data = (await response.json()) as ChatCompletionResponse;
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.trim().length === 0) {
    throw new MistralError("Mistral returned an empty response.", 502);
  }
  return content;
}

export async function mistralChatStream(
  messages: MistralMessage[],
  options?: { temperature?: number; maxTokens?: number }
): Promise<ReadableStream<Uint8Array>> {
  const response = await mistralFetch("/chat/completions", {
    method: "POST",
    headers: { Accept: "text/event-stream" },
    body: JSON.stringify({
      model: getMistralModel(),
      messages,
      temperature: options?.temperature ?? 0.4,
      max_tokens: options?.maxTokens ?? 4096,
      stream: true,
    }),
  });

  if (!response.ok || !response.body) {
    throw new MistralError(
      `Mistral API error (${response.status}).`,
      response.status === 429 ? 429 : 502
    );
  }

  return response.body;
}

export async function readMistralStream(
  upstream: ReadableStream<Uint8Array>,
  onDelta: (text: string) => void
): Promise<void> {
  const reader = upstream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") return;
      try {
        const chunk = JSON.parse(payload) as MistralStreamChunk;
        const delta = chunk.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta.length > 0) {
          onDelta(delta);
        }
      } catch {
        continue;
      }
    }
  }
}

export function stripMarkdownFences(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*\n([\s\S]*?)\n```\s*$/);
  return (fenceMatch ? fenceMatch[1] : trimmed).trim();
}

export function extractJsonPayload(text: string): string | null {
  const cleaned = stripMarkdownFences(text);
  const start = cleaned.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < cleaned.length; i++) {
    const char = cleaned[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
    } else if (char === "{") {
      depth++;
    } else if (char === "}") {
      depth--;
      if (depth === 0) return cleaned.slice(start, i + 1);
    }
  }
  return null;
}

export function parseManifestFromText(text: string, fallbackBrand: string): SiteManifest | null {
  const payload = extractJsonPayload(text);
  if (!payload) return null;
  try {
    const parsed = JSON.parse(payload) as unknown;
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    if (!candidate.meta || !candidate.hero || !candidate.catalog) return null;
    return normalizeManifest(parsed, fallbackBrand);
  } catch {
    return null;
  }
}

export function manifestGenerationSystemPrompt(input: {
  city: string;
  currency: string;
  themeId?: string;
}): string {
  const theme = input.themeId ?? "electric-midnight";
  return [
    "You are the site generator for DOTHOST.CO, a storefront builder for South African businesses.",
    "Given a business description, output ONLY a single valid JSON object — no markdown fences, no commentary.",
    "The JSON must match this TypeScript shape exactly:",
    "{",
    '  "meta": { "brandName": string, "city": string, "countryCode": "ZA", "whatsappNumber": string, "currency": string, "liveStatusTest": string },',
    '  "hero": { "headline": string, "subheadline": string, "primaryCta": string },',
    '  "theme": { "themeId": "obsidian-gold" | "electric-midnight" | "titanium-light", "headerVariant": string },',
    '  "catalog": { "categories": string[], "items": [{ "id": string, "name": string, "price": number, "category": string, "description": string, "tags": string[], "inStock": boolean }] }',
    "}",
    "Rules:",
    `- "city" must be a South African city (default "${input.city}").`,
    `- "currency" must be "${input.currency}".`,
    '- "whatsappNumber" must be international format without "+" (e.g. "27821234567"); if the description does not include a number, use "27000000000".',
    `- "theme.themeId" must be "${theme}" unless the description clearly suits another theme.`,
    "- Generate 3-5 catalog categories and 6-12 realistic items with prices as plain numbers in the local currency (no symbols).",
    '- Every item needs a stable kebab-case "id".',
    '- Write "liveStatusTest" as a short, friendly "open now" style status line.',
    "Output must be parseable by JSON.parse. Do not wrap the JSON in code fences.",
  ].join("\n");
}

export function manifestPatchSystemPrompt(): string {
  return [
    "You are the live editing assistant inside the DOTHOST.CO Builder Studio.",
    "The user will send the current site manifest as JSON and describe changes in natural language.",
    "First respond with one short friendly sentence confirming what you are changing (plain text).",
    "Then output the COMPLETE updated manifest as one valid JSON object — no markdown fences, no commentary after it.",
    "Preserve every field you were not asked to change, keep item ids stable, and keep all prices as plain numbers.",
    "The JSON must match the SiteManifest shape (meta, hero, theme, catalog).",
    "The final output must end with the JSON object so it can be extracted as the last balanced {...} block.",
  ].join("\n");
}
