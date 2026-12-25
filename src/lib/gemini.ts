import { GoogleGenAI, type ContentListUnion } from "@google/genai";
import { z } from "zod";
import { SAFETY_SYSTEM_RULES } from "@/lib/safety";

const TOTAL_TIMEOUT_MS = 30_000;
const PRIMARY_MODEL_TIMEOUT_MS = 12_000;

export class MissingApiKeyError extends Error {
  constructor() {
    super(
      "GEMINI_API_KEY is missing. Add it to your .env.local file (or Vercel Environment Variables) and restart the server."
    );
    this.name = "MissingApiKeyError";
  }
}

export class RateLimitError extends Error {
  constructor(
    message = "Gemini API is busy or hit free-tier limits right now. Please wait a moment and try again."
  ) {
    super(message);
    this.name = "RateLimitError";
  }
}

export class TimeoutError extends Error {
  constructor(
    message = "The AI took too long to respond (over 30 seconds). Please try again."
  ) {
    super(message);
    this.name = "TimeoutError";
  }
}

export class InvalidAiResponseError extends Error {
  constructor(
    message = "The AI returned an unexpected response format. Please try again."
  ) {
    super(message);
    this.name = "InvalidAiResponseError";
  }
}

export function getPrimaryModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export function getFallbackModel(): string {
  return process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.8-flash";
}

function getClient(timeoutMs: number): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingApiKeyError();
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      // 1 attempt = disable SDK's hidden retries (default is 5 attempts)
      retryOptions: { attempts: 1 },
    },
  });
}

function extractErrorDetails(error: unknown): {
  status: number;
  message: string;
  name: string;
} {
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error ? error.message : String(error);
  const cause =
    typeof error === "object" && error !== null && "cause" in error
      ? (error as { cause?: { code?: string; message?: string } }).cause
      : undefined;
  const fullMessage = cause?.code
    ? `${message} (${cause.code}${cause.message ? `: ${cause.message}` : ""})`
    : message;
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : NaN;

  return { status, message: fullMessage, name };
}

function isTimeoutError(error: unknown): boolean {
  const { name, message } = extractErrorDetails(error);
  return (
    error instanceof TimeoutError ||
    name === "AbortError" ||
    /abort|timeout|timed out|UND_ERR_HEADERS_TIMEOUT|DEADLINE_EXCEEDED/i.test(
      message
    )
  );
}

function isRateLimitOrTransientError(error: unknown): boolean {
  const { status, message } = extractErrorDetails(error);
  return (
    isTimeoutError(error) ||
    status === 429 ||
    status === 503 ||
    status === 504 ||
    /429|503|504|resource_exhausted|quota|rate ?limit|high demand|overloaded|too many requests|unavailable|fetch failed/i.test(
      message
    )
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
  // Check API key upfront before starting timers
  if (!process.env.GEMINI_API_KEY?.trim()) {
    throw new MissingApiKeyError();
  }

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

  const deadline = Date.now() + TOTAL_TIMEOUT_MS;
  let lastError: unknown = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const usedFallback = i > 0;
    const hasFallback = i < modelsToTry.length - 1;
    const remainingMs = deadline - Date.now();

    if (remainingMs <= 1000) {
      lastError = new TimeoutError();
      break;
    }

    const attemptTimeoutMs = hasFallback
      ? Math.min(PRIMARY_MODEL_TIMEOUT_MS, remainingMs)
      : remainingMs;

    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(new TimeoutError()),
      attemptTimeoutMs
    );
    const attemptStart = Date.now();

    try {
      const ai = getClient(attemptTimeoutMs);
      const response = await ai.models.generateContent({
        model,
        contents: options.contents,
        config: {
          systemInstruction: fullSystemInstruction,
          responseMimeType: "application/json",
          responseJsonSchema: options.jsonSchema,
          temperature: options.temperature ?? 0.3,
          abortSignal: controller.signal,
        },
      });

      const elapsedMs = Date.now() - attemptStart;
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
        console.warn(
          `[Gemini ${model}] Zod validation failed (${elapsedMs}ms):`,
          validated.error.flatten()
        );
        throw new InvalidAiResponseError(
          "Gemini response did not match the expected structure."
        );
      }

      console.info(
        `[Gemini ${model}] OK in ${elapsedMs}ms${usedFallback ? " (fallback)" : ""}`
      );
      return {
        data: validated.data,
        modelUsed: model,
        usedFallback,
      };
    } catch (error) {
      const elapsedMs = Date.now() - attemptStart;
      const details = extractErrorDetails(error);
      lastError = isTimeoutError(error) ? new TimeoutError() : error;

      if (error instanceof MissingApiKeyError) {
        throw error;
      }

      console.warn(
        `[Gemini ${model}] Failed in ${elapsedMs}ms (status=${Number.isNaN(details.status) ? "n/a" : details.status}): ${details.message.slice(0, 240)}`
      );

      if (hasFallback && (isRateLimitOrTransientError(error) || error instanceof InvalidAiResponseError)) {
        continue;
      }

      if (!hasFallback) {
        break;
      }
      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastError instanceof TimeoutError) {
    throw lastError;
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
  if (error instanceof TimeoutError) {
    return { status: 504, message: error.message, code: "TIMEOUT" };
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
      message:
        "Your GEMINI_API_KEY looks invalid. Double-check it in .env.local or Vercel settings.",
      code: "INVALID_API_KEY",
    };
  }
  return {
    status: 500,
    message:
      "The AI service returned an unexpected error. Please try again in a moment.",
    code: "AI_ERROR",
  };
}
