import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  formatGeminiErrorResponse,
  generateStructuredJson,
} from "@/lib/gemini";
import { detectRestrictedHazard } from "@/lib/safety";
import { StepsResponseSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  objectName: z.string().min(1).max(200),
  material: z.string().max(200).default("Unknown"),
  condition: z.string().max(200).default("Unknown"),
  country: z.string().min(1).max(100),
  ideaTitle: z.string().min(1).max(200),
  ideaType: z.enum(["transform", "recycle", "donate"]),
  ideaDescription: z.string().max(500).default(""),
  materials: z.array(z.string()).max(15).default([]),
});

const STEPS_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    title: { type: "string" },
    overview: { type: "string" },
    safetyNote: { type: ["string", "null"] },
    estimatedImpact: { type: "string" },
    steps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          stepNumber: { type: "integer" },
          title: { type: "string" },
          instruction: { type: "string" },
          tip: { type: ["string", "null"] },
          warning: { type: ["string", "null"] },
        },
        required: ["stepNumber", "title", "instruction", "tip", "warning"],
      },
    },
  },
  required: ["title", "overview", "safetyNote", "estimatedImpact", "steps"],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Missing project details to build your guide." },
        { status: 400 }
      );
    }

    const {
      objectName,
      material,
      condition,
      country,
      ideaTitle,
      ideaType,
      ideaDescription,
      materials,
    } = parsed.data;

    const hazard = detectRestrictedHazard(`${objectName} ${material} ${ideaTitle}`);
    if (hazard) {
      return NextResponse.json(
        {
          error: `Safety block: we cannot generate DIY steps involving ${hazard}. Please use the Throw away flow for safe collection-point guidance.`,
          code: "HAZARD_BLOCKED",
        },
        { status: 400 }
      );
    }

    const prompt = `Create a clear, encouraging, bite-sized step-by-step guide so a beginner can actually finish this project right now.

Object: ${objectName} (${material}, condition: ${condition})
Country: ${country}
Chosen path: ${ideaType} — "${ideaTitle}"
Description: ${ideaDescription}
Materials listed: ${materials.join(", ") || "Basic household items"}

Rules:
- Provide 4 to 7 simple, concrete steps (numbered starting at 1).
- Each step should be quick to read on a phone screen: short title + clear 1–3 sentence instruction.
- Include a helpful optional "tip" (e.g. a shortcut or neat trick) where useful, otherwise null.
- Include a short "warning" if there is any sharp edge, hot water, or dust precaution, otherwise null.
- If the path is "recycle" or "donate", include a reminder to check local rules in ${country} and NEVER invent addresses, store names, or drop-off centers.
- Set "estimatedImpact" to one friendly sentence celebrating what was kept out of the trash (e.g. "You gave 1 clean glass jar a new home and kept it out of the trash!").`;

    const result = await generateStructuredJson({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      schema: StepsResponseSchema,
      jsonSchema: STEPS_JSON_SCHEMA,
      systemInstruction:
        "You are SecondChance's friendly step-by-step coach. Make every step practical, safe, and easy to follow on mobile.",
      temperature: 0.35,
    });

    const normalizedSteps = result.data.steps.map((s, idx) => ({
      ...s,
      stepNumber: idx + 1,
    }));

    return NextResponse.json({
      ...result.data,
      steps: normalizedSteps,
      _meta: { modelUsed: result.modelUsed, usedFallback: result.usedFallback },
    });
  } catch (error) {
    const formatted = formatGeminiErrorResponse(error);
    return NextResponse.json(
      { error: formatted.message, code: formatted.code },
      { status: formatted.status }
    );
  }
}
