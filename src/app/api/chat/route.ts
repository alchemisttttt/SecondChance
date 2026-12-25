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
import { ChatMessageSchema, ChatResponseSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  objectName: z.string().min(1).max(200),
  country: z.string().min(1).max(100),
  projectTitle: z.string().min(1).max(200),
  currentStepNumber: z.number().int().min(1),
  currentStepTitle: z.string().max(200),
  currentStepInstruction: z.string().max(1000),
  history: z.array(ChatMessageSchema).max(16).default([]),
  question: z.string().min(1).max(500),
});

const CHAT_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    reply: { type: "string" },
    safetyAlert: { type: "boolean" },
    hazardCategory: {
      type: ["string", "null"],
      enum: [...RESTRICTED_HAZARD_CATEGORIES, null],
    },
  },
  required: ["reply", "safetyAlert", "hazardCategory"],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a short question." },
        { status: 400 }
      );
    }

    const {
      objectName,
      country,
      projectTitle,
      currentStepNumber,
      currentStepTitle,
      currentStepInstruction,
      history,
      question,
    } = parsed.data;

    // Belt-and-suspenders check on user message for restricted DIY hazards
    const userHazard = detectRestrictedHazard(question);
    if (userHazard) {
      const guidance = HAZARD_DISPOSAL_GUIDANCE[userHazard];
      return NextResponse.json({
        reply: `I can't help with DIY steps involving ${userHazard}. ${guidance.warning} Instead, take them to: ${guidance.collectionPoint} (Check local rules in ${country}—I won't invent addresses.)`,
        safetyAlert: true,
        hazardCategory: userHazard,
      });
    }

    const formattedHistory = history
      .slice(-8)
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
      .join("\n");

    const prompt = `Context:
- Object: ${objectName}
- Country: ${country}
- Project: ${projectTitle}
- Current step (${currentStepNumber}): "${currentStepTitle}" — ${currentStepInstruction}
${formattedHistory ? `\nRecent conversation:\n${formattedHistory}` : ""}

User's question: "${question}"

Answer concisely and practically (2–4 sentences max) as a helpful crafting/recycling assistant.
- Suggest safe household substitutes if they are missing a tool or supply.
- If the question involves ANY restricted item (${RESTRICTED_HAZARD_CATEGORIES.join(", ")}), set safetyAlert=true, set hazardCategory, refuse DIY instructions clearly, warn about the risk, and mention the proper collection point category without inventing any addresses.
- Remind them to check local rules in ${country} if the answer involves recycling or disposal.`;

    const result = await generateStructuredJson({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      schema: ChatResponseSchema,
      jsonSchema: CHAT_JSON_SCHEMA,
      systemInstruction:
        "You are SecondChance's helpful, safety-first step coach. Keep answers warm, brief, and practical.",
      temperature: 0.35,
    });

    return NextResponse.json({
      ...result.data,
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
