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
import { DisposeResponseSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  objectName: z.string().min(1).max(200),
  material: z.string().max(200).default("Unknown"),
  condition: z.string().max(200).default("Unknown"),
  country: z.string().min(1).max(100),
  isHazard: z.boolean().optional(),
  hazardCategory: z.enum(RESTRICTED_HAZARD_CATEGORIES).nullable().optional(),
});

const DISPOSE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    reusableNote: { type: ["string", "null"] },
    binOrPoint: { type: "string" },
    preparationSteps: {
      type: "array",
      items: { type: "string" },
    },
    safetyWarning: { type: ["string", "null"] },
    hazardCategory: {
      type: ["string", "null"],
      enum: [...RESTRICTED_HAZARD_CATEGORIES, null],
    },
    countryReminder: { type: "string" },
    searchTip: { type: "string" },
  },
  required: [
    "reusableNote",
    "binOrPoint",
    "preparationSteps",
    "safetyWarning",
    "hazardCategory",
    "countryReminder",
    "searchTip",
  ],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Missing object details for disposal guidance." },
        { status: 400 }
      );
    }

    const { objectName, material, condition, country, isHazard, hazardCategory } =
      parsed.data;

    // Immediate deterministic safeguard for restricted hazardous items
    const detectedHazard =
      hazardCategory ??
      detectRestrictedHazard(`${objectName} ${material}`);

    if (isHazard || detectedHazard) {
      const cat = detectedHazard ?? hazardCategory ?? null;
      const guidance = cat ? HAZARD_DISPOSAL_GUIDANCE[cat] : null;
      return NextResponse.json({
        reusableNote: null,
        binOrPoint:
          guidance?.collectionPoint ||
          "Authorized household hazardous waste collection point",
        preparationSteps: guidance?.steps || [
          "Keep the item sealed and intact.",
          "Do not place it in regular household trash or recycling.",
          "Take it to a specialized municipal or retail take-back point.",
        ],
        safetyWarning:
          guidance?.warning ||
          "This item can be dangerous if crushed, opened, or thrown in household trash.",
        hazardCategory: cat,
        countryReminder: `Collection rules vary across ${country}. Always check your local council or municipal waste website to confirm where to drop this off.`,
        searchTip: `Try searching your city name plus "${cat || "hazardous waste"} drop-off" on your local government website.`,
      });
    }

    const prompt = `The user chose to throw away / dispose of this object:
- Object: ${objectName}
- Material: ${material}
- Condition: ${condition}
- Country: ${country}

Rules:
- Respect their choice completely—do NOT lecture or guilt-trip them.
- If the object appears clean, intact, and could still easily be reused or donated, include ONE gentle, single-sentence mention in "reusableNote" (e.g. "Since it looks intact, a local thrift shop or neighbor might still use it—but if you'd rather let it go, here's how to dispose of it properly."). Otherwise set reusableNote to null.
- In "binOrPoint", name the most appropriate general bin or collection point category in ${country} (e.g. glass recycling bank, curbside paper recycling, general waste, household hazardous waste depot).
- In "preparationSteps", give 2 to 5 short, practical steps (e.g., empty, rinse, remove lid/label if needed, separate materials).
- If it belongs to any restricted hazard category (${RESTRICTED_HAZARD_CATEGORIES.join(", ")}), set hazardCategory and write a clear safetyWarning. Otherwise null.
- In "countryReminder", clearly remind the user that recycling/bin rules vary by town and municipality in ${country}, so check local guidelines.
- In "searchTip", suggest what phrase to search online to find an official municipal drop-off. NEVER invent specific street addresses, phone numbers, store names, or recycling center names.`;

    const result = await generateStructuredJson({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      schema: DisposeResponseSchema,
      jsonSchema: DISPOSE_JSON_SCHEMA,
      systemInstruction:
        "You are SecondChance, a respectful, practical waste-sorting assistant. Always respect the user's decision, follow safety rules, and never fabricate locations.",
      temperature: 0.25,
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
