import { z } from "zod";
import { RESTRICTED_HAZARD_CATEGORIES } from "@/lib/safety";

export const HazardCategorySchema = z.enum(RESTRICTED_HAZARD_CATEGORIES);

export const IdentifyResponseSchema = z.object({
  status: z.enum(["identified", "unsure", "no_object"]),
  objectName: z.string().default(""),
  material: z.string().default(""),
  condition: z.string().default(""),
  confidence: z.number().min(0).max(1).default(0),
  question: z.string().nullable().default(null),
  options: z.array(z.string()).max(5).default([]),
  isHazard: z.boolean().default(false),
  hazardCategory: HazardCategorySchema.nullable().default(null),
  safetyWarning: z.string().nullable().default(null),
  note: z.string().default(""),
});

export type IdentifyResponse = z.infer<typeof IdentifyResponseSchema>;

export interface ConfirmedObject {
  objectName: string;
  material: string;
  condition: string;
  isHazard?: boolean;
  hazardCategory?: z.infer<typeof HazardCategorySchema> | null;
  safetyWarning?: string | null;
  userNotes?: string;
  country: string;
}

export const IdeaSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.enum(["transform", "recycle", "donate"]),
  shortDescription: z.string(),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  timeEstimate: z.string(),
  materials: z.array(z.string()).max(10),
  photoQuery: z.string(),
  impactSummary: z.string(),
});

export type Idea = z.infer<typeof IdeaSchema>;

export const IdeasResponseSchema = z.object({
  worthwhile: z.boolean(),
  safe: z.boolean(),
  verdictTitle: z.string(),
  reason: z.string(),
  hazardCategory: HazardCategorySchema.nullable().default(null),
  disposalSummary: z.string().nullable().default(null),
  ideas: z.array(IdeaSchema).max(3).default([]),
  countryReminder: z.string(),
});

export type IdeasResponse = z.infer<typeof IdeasResponseSchema>;

export const StepItemSchema = z.object({
  stepNumber: z.number().int().min(1),
  title: z.string(),
  instruction: z.string(),
  tip: z.string().nullable().default(null),
  warning: z.string().nullable().default(null),
});

export const StepsResponseSchema = z.object({
  title: z.string(),
  overview: z.string(),
  safetyNote: z.string().nullable().default(null),
  estimatedImpact: z.string(),
  steps: z.array(StepItemSchema).min(1).max(12),
});

export type StepsResponse = z.infer<typeof StepsResponseSchema>;

export const ChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatResponseSchema = z.object({
  reply: z.string(),
  safetyAlert: z.boolean().default(false),
  hazardCategory: HazardCategorySchema.nullable().default(null),
});

export type ChatResponse = z.infer<typeof ChatResponseSchema>;

export const DisposeResponseSchema = z.object({
  reusableNote: z.string().nullable().default(null),
  binOrPoint: z.string(),
  preparationSteps: z.array(z.string()).min(1).max(8),
  safetyWarning: z.string().nullable().default(null),
  hazardCategory: HazardCategorySchema.nullable().default(null),
  countryReminder: z.string(),
  searchTip: z.string(),
});

export type DisposeResponse = z.infer<typeof DisposeResponseSchema>;

export interface PhotoResult {
  url: string | null;
  alt: string;
  author: string | null;
  authorUrl: string | null;
  pixabayUrl: string | null;
  fallback: boolean;
}
