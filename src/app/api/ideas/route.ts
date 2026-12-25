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
import { IdeasResponseSchema } from "@/lib/schemas";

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

const IDEAS_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    worthwhile: { type: "boolean" },
    safe: { type: "boolean" },
    verdictTitle: { type: "string" },
    reason: { type: "string" },
    hazardCategory: {
      type: ["string", "null"],
      enum: [...RESTRICTED_HAZARD_CATEGORIES, null],
    },
    disposalSummary: { type: ["string", "null"] },
    ideas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          type: { type: "string", enum: ["transform", "recycle", "donate"] },
          shortDescription: { type: "string" },
          difficulty: { type: "string", enum: ["Easy", "Medium", "Hard"] },
          timeEstimate: { type: "string" },
          materials: { type: "array", items: { type: "string" } },
          photoQuery: { type: "string" },
          impactSummary: { type: "string" },
        },
        required: [
          "id",
          "title",
          "type",
          "shortDescription",
          "difficulty",
          "timeEstimate",
          "materials",
          "photoQuery",
          "impactSummary",
        ],
      },
    },
    countryReminder: { type: "string" },
  },
  required: [
    "worthwhile",
    "safe",
    "verdictTitle",
    "reason",
    "hazardCategory",
    "disposalSummary",
    "ideas",
    "countryReminder",
  ],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Missing object details. Please go back and try again." },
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
        worthwhile: false,
        safe: false,
        verdictTitle: "Not safe for DIY — dispose properly instead",
        reason:
          guidance?.warning ||
          "This item belongs to a restricted safety category, so we cannot recommend DIY upcycling or reuse projects.",
        hazardCategory: cat,
        disposalSummary:
          guidance?.collectionPoint ||
          "Bring it to an appropriate hazardous-waste or specialized collection point.",
        ideas: [],
        countryReminder: `Disposal rules differ across ${country}. Always check your local municipal website for the right drop-off point category.`,
      });
    }

    const prompt = `The user wants to give this object a new life:
- Object: ${objectName}
- Material: ${material}
- Condition: ${condition}
- User's country: ${country}

Step 1: Honestly judge if reusing/transforming/recycling/donating this item is SAFE and WORTHWHILE.
- If it belongs to a restricted hazard category (${RESTRICTED_HAZARD_CATEGORIES.join(", ")}), set safe=false, worthwhile=false, hazardCategory to the matching category, ideas=[], explain why clearly in "reason", and give a general collection-point summary in "disposalSummary".
- If it is heavily broken, contaminated (moldy food, soaked dirty paper, shattered glass), unsafe for food/kids, or truly not worth the effort/glue/energy, set worthwhile=false (safe=true or false accordingly), ideas=[], explain honestly why in "reason", and summarize proper disposal in "disposalSummary".

Step 2: Only if safe=true AND worthwhile=true, return EXACTLY 3 practical, genuinely useful ideas (mix of "transform", "recycle", or "donate" as fits best for the item and condition).
For each idea:
- id: short unique slug (e.g. "herb-planter")
- title: clear friendly title
- type: "transform" | "recycle" | "donate"
- shortDescription: 1-2 encouraging sentences
- difficulty: "Easy" | "Medium" | "Hard"
- timeEstimate: e.g. "10–15 min" or "25 min"
- materials: short realistic household list (e.g. ["Warm soapy water", "Scissors", "Twine"])
- photoQuery: 2-4 simple English keywords that match a real stock photo on Pixabay (e.g. "glass jar herb planter", "glass recycling bin")
- impactSummary: short phrase about what is saved (e.g. "Keeps 1 glass jar out of the trash")

Always include countryReminder tailored to ${country} reminding the user to verify local rules, without inventing any street addresses or center names.`;

    const result = await generateStructuredJson({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      schema: IdeasResponseSchema,
      jsonSchema: IDEAS_JSON_SCHEMA,
      systemInstruction:
        "You are SecondChance, an honest sustainability advisor. Never force bad or unsafe DIY ideas. Prioritize safety and real usefulness.",
      temperature: 0.4,
    });

    const data = { ...result.data };
    if (!data.safe || !data.worthwhile || data.hazardCategory) {
      data.ideas = [];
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
