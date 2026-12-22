export const RESTRICTED_HAZARD_CATEGORIES = [
  "batteries",
  "aerosols",
  "gas cylinders",
  "chemicals",
  "medicines",
  "needles",
  "fluorescent bulbs",
  "electrical appliances",
] as const;

export type HazardCategory = (typeof RESTRICTED_HAZARD_CATEGORIES)[number];

export const SAFETY_SYSTEM_RULES = `
SAFETY RULES (MANDATORY — NEVER BREAK THESE):
1. NEVER suggest, encourage, or give steps for DIY projects, crafts, opening, cutting, burning, or repairing involving ANY of these restricted items:
   - batteries (including lithium-ion, coin/button, AA/AAA, power banks)
   - aerosols / pressurized spray cans
   - gas cylinders / propane or butane canisters
   - chemicals (solvents, paint thinner, bleach, pesticides, motor oil, cleaning agents, mystery liquids)
   - medicines / pharmaceuticals / supplements
   - needles / syringes / sharps
   - fluorescent bulbs / CFLs / mercury lamps
   - electrical appliances / electronics / corded or plug-in devices (toasters, kettles, blenders, chargers, hairdryers, etc.)
   If the object falls into any of these categories (or a user asks to do DIY with one in chat):
   - Refuse the DIY project clearly and politely.
   - Give a concise safety warning explaining the hazard (fire, toxic fumes, mercury, shock, sharp injury, poisoning, etc.).
   - Direct the user to an appropriate hazardous-waste / e-waste / pharmacy / sharps / battery collection point category.
2. Recycling and disposal rules differ by country and municipality. Always tailor guidance to the user's selected country when provided, AND remind the user to verify their local municipal rules before disposing.
3. NEVER invent street addresses, phone numbers, store names, opening hours, or specific local recycling center locations. Only name general collection point categories (e.g., "local household hazardous waste drop-off", "pharmacy take-back program", "supermarket battery bin", "municipal e-waste depot") and tell the user how to search their local council/city website.
4. Keep tone friendly, practical, honest, and concise. Prioritize safety and honesty over forcing an upcycling idea.
`.trim();

const HAZARD_KEYWORD_MAP: Array<{ category: HazardCategory; patterns: RegExp[] }> = [
  {
    category: "batteries",
    patterns: [/\bbatter(y|ies)\b/i, /\bpower ?bank\b/i, /\blithium\b/i, /\bcoin cell\b/i, /\baa\b/i, /\baaa\b/i],
  },
  {
    category: "aerosols",
    patterns: [/\baerosol\b/i, /\bspray can\b/i, /\bdeodorant spray\b/i, /\bhairspray\b/i, /\bspray paint\b/i],
  },
  {
    category: "gas cylinders",
    patterns: [/\bgas cylinder\b/i, /\bpropane\b/i, /\bbutane\b/i, /\bcanister\b/i, /\bgas tank\b/i, /\bfire extinguisher\b/i],
  },
  {
    category: "chemicals",
    patterns: [
      /\bchemical\b/i,
      /\bbleach\b/i,
      /\bsolvent\b/i,
      /\bpesticide\b/i,
      /\bherbicide\b/i,
      /\bacid\b/i,
      /\bmotor oil\b/i,
      /\bpaint thinner\b/i,
      /\bantifreeze\b/i,
      /\bacetone\b/i,
    ],
  },
  {
    category: "medicines",
    patterns: [/\bmedicine\b/i, /\bmedication\b/i, /\bprescription\b/i, /\bpills?\b/i, /\btablets?\b/i, /\bpharmaceutical\b/i, /\bsirup\b/i, /\binhaler\b/i],
  },
  {
    category: "needles",
    patterns: [/\bneedle\b/i, /\bsyringe\b/i, /\bsharps\b/i, /\blancet\b/i, /\bepipen\b/i],
  },
  {
    category: "fluorescent bulbs",
    patterns: [/\bfluorescent\b/i, /\bcfl\b/i, /\bmercury lamp\b/i, /\bneon tube\b/i, /\btube light\b/i],
  },
  {
    category: "electrical appliances",
    patterns: [
      /\bappliance\b/i,
      /\btoaster\b/i,
      /\bkettle\b/i,
      /\bblender\b/i,
      /\bmicrowave\b/i,
      /\bhair ?dryer\b/i,
      /\biron\b/i,
      /\bvacuum\b/i,
      /\bcharger\b/i,
      /\blaptop\b/i,
      /\bphone\b/i,
      /\btelevision\b/i,
      /\btv\b/i,
      /\bprinter\b/i,
      /\brouter\b/i,
      /\bpower cord\b/i,
      /\belectronic\b/i,
      /\bcoffee maker\b/i,
      /\blamp\b/i,
    ],
  },
];

/**
 * Deterministic client/server pre-check for restricted hazardous items.
 * Works alongside the AI's own safety check as a belt-and-suspenders safeguard.
 */
export function detectRestrictedHazard(text: string): HazardCategory | null {
  if (!text) return null;
  for (const entry of HAZARD_KEYWORD_MAP) {
    if (entry.patterns.some((pattern) => pattern.test(text))) {
      return entry.category;
    }
  }
  return null;
}

export const HAZARD_DISPOSAL_GUIDANCE: Record<
  HazardCategory,
  { warning: string; collectionPoint: string; steps: string[] }
> = {
  batteries: {
    warning:
      "Batteries can leak toxic chemicals, short-circuit, overheat, or catch fire. Never open, crush, puncture, or craft with them.",
    collectionPoint: "Battery recycling bin (often at supermarkets or hardware stores) or a household hazardous waste depot.",
    steps: [
      "Keep damaged or swollen batteries away from heat and flammable items.",
      "Tape over exposed terminals (especially on lithium-ion or 9V batteries) with clear packing or electrical tape.",
      "Store in a cool, dry, non-metal container until drop-off.",
      "Take them to a dedicated battery drop-off point—never put them in regular trash or curbside recycling.",
    ],
  },
  aerosols: {
    warning:
      "Aerosol cans are pressurized and may contain flammable propellants or chemicals. Never puncture, heat, crush, or reuse them for DIY projects.",
    collectionPoint: "Local household hazardous waste facility (or metal recycling only if completely empty and your local rules allow it).",
    steps: [
      "Do not puncture, flatten, or spray outdoors to force-empty the can.",
      "If any product or pressure remains, keep it upright in a cool place.",
      "Bring partially full cans to a household hazardous waste drop-off.",
      "Check your local council's rules before placing completely empty cans in curbside recycling.",
    ],
  },
  "gas cylinders": {
    warning:
      "Gas cylinders contain pressurized flammable gas and pose a severe explosion and fire risk. Never cut, pierce, or repurpose them.",
    collectionPoint: "Original gas retailer exchange program, authorized supplier, or municipal hazardous waste center.",
    steps: [
      "Ensure the valve is tightly closed and keep the cylinder upright outdoors or in a well-ventilated area.",
      "Keep it away from sparks, heat, and enclosed car trunks if possible during transport.",
      "Never place gas canisters or cylinders in household trash or curbside metal bins.",
      "Return it to a retailer exchange program or hazardous waste drop-off point.",
    ],
  },
  chemicals: {
    warning:
      "Household and industrial chemicals can cause burns, toxic fumes, poisoning, or water contamination. Never mix them or reuse their containers for crafts.",
    collectionPoint: "Household hazardous waste (HHW) collection center or municipal chemical take-back event.",
    steps: [
      "Keep the chemical in its original labeled container—never pour it down drains, sinks, or storm gutters.",
      "Seal the cap tightly and place the container upright inside a secondary plastic tub if leaking.",
      "Store out of reach of children and pets until drop-off.",
      "Bring it to a household hazardous waste collection facility.",
    ],
  },
  medicines: {
    warning:
      "Unused or expired medicines can cause accidental poisoning and pollute waterways if flushed or trashed improperly.",
    collectionPoint: "Pharmacy medicine take-back box or municipal hazardous/medical waste collection program.",
    steps: [
      "Leave medicines in their original containers so pharmacists can identify them if needed.",
      "Cross out or peel off personal prescription information (name, address) before drop-off.",
      "Do not flush pills or liquids down the toilet unless official local instructions specifically say so.",
      "Drop them off at a participating pharmacy or authorized take-back location.",
    ],
  },
  needles: {
    warning:
      "Needles, syringes, and sharps can cause serious injuries and transmit bloodborne infections. Never handle loose sharps or attempt to reuse them.",
    collectionPoint: "Authorized sharps disposal container drop-off (pharmacy, clinic, or municipal medical waste site).",
    steps: [
      "Never recap, bend, or break a used needle.",
      "Place immediately in an approved puncture-resistant sharps container (or follow local rules for a heavy-duty rigid plastic jug taped shut and clearly labeled).",
      "Never put loose sharps into regular trash or recycling bags.",
      "Bring the sealed container to a pharmacy, clinic, or municipal sharps collection point.",
    ],
  },
  "fluorescent bulbs": {
    warning:
      "Fluorescent tubes and CFL bulbs contain small amounts of toxic mercury vapor. Never break them or use them for DIY projects.",
    collectionPoint: "Retail bulb recycling bin (common at hardware stores) or municipal hazardous waste / e-waste depot.",
    steps: [
      "Handle bulbs carefully to avoid breaking the glass.",
      "Wrap intact bulbs in newspaper or place them back in a cardboard sleeve for transport.",
      "If one breaks, ventilate the room, avoid using a vacuum cleaner, and follow official local cleanup guidance.",
      "Drop intact bulbs off at a dedicated bulb recycling or hazardous waste point.",
    ],
  },
  "electrical appliances": {
    warning:
      "Electrical appliances carry shock, fire, capacitor, and e-waste hazards. No DIY projects, rewiring, or dismantling should be attempted.",
    collectionPoint: "Authorized e-waste recycling center, municipal depot, or retailer take-back program.",
    steps: [
      "Unplug the appliance and let it cool completely; remove any removable batteries for separate battery recycling.",
      "Do not cut off the cord or open the housing.",
      "Erase personal data if it is a smart device.",
      "Drop it off at an e-waste collection point (or donate intact working items if safe and clean).",
    ],
  },
};

export const POPULAR_COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Germany",
  "France",
  "Netherlands",
  "Spain",
  "Italy",
  "Sweden",
  "Norway",
  "Denmark",
  "Australia",
  "New Zealand",
  "Japan",
  "India",
  "Brazil",
  "Mexico",
  "South Africa",
  "Singapore",
  "Other",
] as const;
