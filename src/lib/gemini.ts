import { GoogleGenAI, type ContentListUnion } from "@google/genai";
import { z } from "zod";
import { SAFETY_SYSTEM_RULES } from "@/lib/safety";

export class MissingApiKeyError extends Error {
  constructor() {
    super(
      "GEMINI_API_KEY is missing. Add it to your .env.local file (or Vercel Environment Variables) and restart the server."
    );
    this.name = "MissingApiKeyError";
  }
}

export class RateLimitError extends Error {
  constructor(message = "Gemini API free-tier limits reached right now. Please wait a moment and try again.") {
    super(message);
    this.name = "RateLimitError";
  }
}

export class InvalidAiResponseError extends Error {
  constructor(message = "The AI returned an unexpected response format. Please try again.") {
    super(message);
    this.name = "InvalidAiResponseError";
  }
}

export function getPrimaryModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
}

export function getFallbackModel(): string {
  return process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.5-flash-lite";
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingApiKeyError();
  }
  return new GoogleGenAI({ apiKey });
}

function isRateLimitOrTransientError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : NaN;

  return (
    status === 429 ||
    status === 503 ||
    /429|503|resource_exhausted|quota|rate ?limit|overloaded|too many requests|unavailable/i.test(msg)
  );
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export interface StructuredGeminiResult<T> {
  data: T;
  modelUsed: string;
  usedFallback: boolean;
}

export async function generateStructuredJson<T>(options: {
  contents: ContentListUnion;
  schema: z.ZodType<T>;
  jsonSchema: Record<string, unknown>;
  systemInstruction?: string;
  temperature?: number;
}): Promise<StructuredGeminiResult<T>> {
  const ai = getClient();
  const primary = getPrimaryModel();
  const fallback = getFallbackModel();
  const modelsToTry = primary === fallback ? [primary] : [primary, fallback];

  const fullSystemInstruction = [
    options.systemInstruction || "",
    SAFETY_SYSTEM_RULES,
    "Always return strictly valid JSON that matches the provided schema. Do not wrap in markdown fences or add extra commentary.",
  ]
    .filter(Boolean)
    .join("\n\n");

  let lastError: unknown = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const usedFallback = i > 0;

    // Allow one quick retry if the JSON fails schema validation
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: options.contents,
          config: {
            systemInstruction: fullSystemInstruction,
            responseMimeType: "application/json",
            responseJsonSchema: options.jsonSchema,
            temperature: options.temperature ?? 0.3,
          },
        });

        const text = response.text;
        if (!text || !text.trim()) {
          throw new InvalidAiResponseError("Gemini returned an empty response.");
        }

        const cleaned = extractJsonText(text);
        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(cleaned);
        } catch {
          throw new InvalidAiResponseError("Gemini returned invalid JSON.");
        }

        const validated = options.schema.safeParse(parsedJson);
        if (!validated.success) {
          console.warn(`[Gemini ${model}] Zod validation failed:`, validated.error.flatten());
          throw new InvalidAiResponseError("Gemini response did not match the expected structure.");
        }

        return {
          data: validated.data,
          modelUsed: model,
          usedFallback,
        };
      } catch (error) {
        lastError = error;

        if (error instanceof MissingApiKeyError) {
          throw error;
        }

        if (error instanceof InvalidAiResponseError) {
          // Retry once on invalid JSON/schema
          if (attempt === 0) continue;
          break;
        }

        if (isRateLimitOrTransientError(error)) {
          console.warn(`[Gemini ${model}] Hit rate limit or transient error, trying fallback if available.`);
          break;
        }

        // Other API error (e.g., invalid key, bad model name, blocked content)
        console.error(`[Gemini ${model}] API error:`, error);
        if (i < modelsToTry.length - 1) {
          break;
        }
        throw error;
      }
    }
  }

  if (isRateLimitOrTransientError(lastError)) {
    throw new RateLimitError();
  }
  if (lastError instanceof InvalidAiResponseError) {
    throw lastError;
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to communicate with Gemini API.");
}

export function formatGeminiErrorResponse(error: unknown): {
  status: number;
  message: string;
  code: string;
} {
  if (error instanceof MissingApiKeyError) {
    return { status: 503, message: error.message, code: "MISSING_API_KEY" };
  }
  if (error instanceof RateLimitError) {
    return { status: 429, message: error.message, code: "RATE_LIMIT" };
  }
  if (error instanceof InvalidAiResponseError) {
    return { status: 502, message: error.message, code: "INVALID_AI_RESPONSE" };
  }
  const msg = error instanceof Error ? error.message : String(error);
  if (/API_KEY_INVALID|invalid api key|unauthorized|401/i.test(msg)) {
    return {
      status: 401,
      message: "Your GEMINI_API_KEY looks invalid. Double-check it in .env.local or Vercel settings.",
      code: "INVALID_API_KEY",
    };
  }
  return {
    status: 500,
    message: "Something went wrong talking to Gemini. Please try again in a moment.",
    code: "AI_ERROR",
  };
}
