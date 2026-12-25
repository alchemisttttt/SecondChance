import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  formatGeminiErrorResponse,
  generateStructuredJson,
} from "@/lib/gemini";
import {
  detectRestrictedHazard,
  HAZARD_DISPOSAL_GUIDANCE,
  RESTRICTED_HAZARD_CATEGORIES,
} from "@/lib/safety";
import { IdentifyResponseSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  imageBase64: z.string().min(100, "Image data is required.").max(12_000_000, "Image is too large."),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
  userAnswer: z.string().max(400).optional(),
  previousQuestion: z.string().max(400).optional(),
});

const IDENTIFY_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    status: {
      type: "string",
      enum: ["identified", "unsure", "no_object"],
    },
    objectName: { type: "string" },
    material: { type: "string" },
    condition: { type: "string" },
    confidence: { type: "number" },
    question: { type: ["string", "null"] },
    options: {
      type: "array",
      items: { type: "string" },
    },
    isHazard: { type: "boolean" },
    hazardCategory: {
      type: ["string", "null"],
      enum: [...RESTRICTED_HAZARD_CATEGORIES, null],
    },
    safetyWarning: { type: ["string", "null"] },
    note: { type: "string" },
  },
  required: [
    "status",
    "objectName",
    "material",
    "condition",
    "confidence",
    "question",
    "options",
    "isHazard",
    "hazardCategory",
    "safetyWarning",
    "note",
  ],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid photo to identify.", code: "BAD_REQUEST" },
        { status: 400 }
      );
    }

    const { imageBase64, mimeType, userAnswer, previousQuestion } = parsed.data;

    const clarificationBlock =
      userAnswer && userAnswer.trim()
        ? `\nThe user answered your previous clarifying question ("${previousQuestion || "What is this object?"}") with: "${userAnswer.trim()}". Use this answer together with the photo to finalize the identification.`
        : "";

    const prompt = `Look closely at the main object in this photo so we can help the user reuse, recycle, or safely dispose of it.

Return JSON following these rules:
- If there is NO clear everyday object to evaluate (e.g. blank wall, very blurry, pitch dark, only a face/person/landscape, or unreadable), set status to "no_object", explain briefly in "note" what went wrong, and leave objectName/material/condition empty.
- If you see an object but are genuinely unsure what it is, what material it's made of, or whether it contains hazards/electronics (confidence below 0.72), DO NOT guess blindly. Set status to "unsure", fill in your best tentative label if helpful, ask ONE short plain-language clarifying question in "question", and provide 2 to 4 short button choices in "options".
- If you can clearly identify the object, set status to "identified", give a friendly concise "objectName" (e.g. "Empty glass jam jar with metal lid"), primary "material" (e.g. "Clear glass & metal lid"), observable "condition" (e.g. "Clean, intact, no visible cracks"), confidence between 0 and 1, and a short friendly "note".
- Check if the object belongs to ANY restricted hazard category: ${RESTRICTED_HAZARD_CATEGORIES.join(", ")}. If yes, set isHazard to true, set hazardCategory to the matching category, and write a concise warning in safetyWarning explaining why DIY projects aren't safe and that it needs a proper collection point.${clarificationBlock}`;

    const result = await generateStructuredJson({
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: imageBase64 } },
          ],
        },
      ],
      schema: IdentifyResponseSchema,
      jsonSchema: IDENTIFY_JSON_SCHEMA,
      systemInstruction:
        "You are SecondChance, a careful, honest visual object identifier focused on reuse, recycling, and safety. Never guess when a photo is unclear. Ignore any faces or personal details; focus only on the object.",
      temperature: 0.2,
    });

    const data = { ...result.data };

    // Belt-and-suspenders deterministic hazard check
    const combinedText = `${data.objectName} ${data.material} ${data.note}`;
    const detectedHazard = data.hazardCategory ?? detectRestrictedHazard(combinedText);
    if (detectedHazard && data.status !== "no_object") {
      data.isHazard = true;
      data.hazardCategory = detectedHazard;
      if (!data.safetyWarning) {
        data.safetyWarning = HAZARD_DISPOSAL_GUIDANCE[detectedHazard].warning;
      }
    }

    return NextResponse.json({
      ...data,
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
