"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  MessageCircle,
  PartyPopper,
  RotateCcw,
  Send,
} from "lucide-react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingLeaf } from "@/components/LoadingLeaf";
import { SafetyAlert } from "@/components/SafetyAlert";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";
import type {
  ChatMessage,
  ChatResponse,
  Idea,
  StepsResponse,
} from "@/lib/schemas";

interface GuideViewProps {
  objectName: string;
  country: string;
  idea: Idea;
  guide: StepsResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onBackToIdeas: () => void;
  onStartOver: () => void;
}

interface StepChatEntry extends ChatMessage {
  safetyAlert?: boolean;
  hazardCategory?: string | null;
}

const SUGGESTION_CHIPS = [
  "I don't have glue, what else can I use?",
  "Can I skip the first step?",
  "Any tip to make it neater?",
];

export function GuideView({
  objectName,
  country,
  idea,
  guide,
  loading,
  error,
  onRetry,
  onBackToIdeas,
  onStartOver,
}: GuideViewProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [completed, setCompleted] = useState(false);

  // Per-step chat histories
  const [chatsByStep, setChatsByStep] = useState<Record<number, StepChatEntry[]>>(
    {}
  );
  const [question, setQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const steps = guide?.steps ?? [];
  const totalSteps = steps.length;
  const currentStep = steps[stepIndex];
  const progressPct =
    totalSteps > 0 ? Math.round(((stepIndex + 1) / totalSteps) * 100) : 0;

  const currentChat = chatsByStep[stepIndex] ?? [];

  async function askQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || !currentStep || chatLoading) return;

    setChatError(null);
    setQuestion("");

    const userEntry: StepChatEntry = { role: "user", content: trimmed };
    const updatedHistory = [...currentChat, userEntry];

    setChatsByStep((prev) => ({
      ...prev,
      [stepIndex]: updatedHistory,
    }));
    setChatLoading(true);

    try {
      const res = await fetchWithTimeout("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objectName,
          country,
          projectTitle: guide?.title || idea.title,
          currentStepNumber: currentStep.stepNumber,
          currentStepTitle: currentStep.title,
          currentStepInstruction: currentStep.instruction,
          history: currentChat.map(({ role, content }) => ({ role, content })),
          question: trimmed,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Could not send your question right now.");
      }

      const aiData = data as ChatResponse;
      setChatsByStep((prev) => ({
        ...prev,
        [stepIndex]: [
          ...(prev[stepIndex] ?? updatedHistory),
          {
            role: "assistant",
            content: aiData.reply,
            safetyAlert: aiData.safetyAlert,
            hazardCategory: aiData.hazardCategory,
          },
        ],
      }));
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : "Network error while asking your question."
      );
    } finally {
      setChatLoading(false);
    }
  }

  if (loading) {
    return (
      <section className="space-y-4 pb-10">
        <LoadingLeaf
          title="Building your step-by-step guide..."
          subtitle={`Preparing simple steps for "${idea.title}".`}
        />
      </section>
    );
  }

  if (error || !guide) {
    return (
      <section className="space-y-4 pb-10">
        <button
          type="button"
          onClick={onBackToIdeas}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-forest/15 bg-white px-3.5 py-2 text-sm font-semibold text-forest hover:bg-mint-soft"
        >
          <ArrowLeft className="h-4 w-4 text-leaf" />
          <span>Back to ideas</span>
        </button>
        <ErrorBanner
          message={error || "We couldn't load the steps right now."}
          onRetry={onRetry}
        />
      </section>
    );
  }

  if (completed) {
    return (
      <section className="animate-fade-up space-y-5 pb-10">
        <div className="rounded-3xl border border-leaf/25 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-mint text-leaf">
            <PartyPopper className="h-10 w-10" />
          </div>
          <span className="mt-4 inline-block rounded-full bg-mint-soft px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-leaf">
            Job done!
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-forest">
            You gave it a second chance
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-forest/75">
            {guide.estimatedImpact ||
              `You kept your ${objectName.toLowerCase()} out of the trash!`}
          </p>

          <div className="mt-6 rounded-2xl border border-forest/10 bg-cream p-4 text-left">
            <p className="text-[11px] font-bold uppercase tracking-wider text-forest/50">
              Saved from the trash
            </p>
            <div className="mt-2 flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-leaf" />
              <div>
                <p className="text-sm font-extrabold text-forest">
                  {objectName}
                </p>
                <p className="text-xs text-forest/70">
                  Completed: {guide.title}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartOver}
            className="mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-leaf px-5 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-leaf-hover active:scale-[0.985]"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Check another object</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="animate-fade-up space-y-5 pb-10">
      {/* Top navigation & progress bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToIdeas}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-forest/15 bg-white px-3.5 py-2 text-sm font-semibold text-forest hover:bg-mint-soft"
          >
            <ArrowLeft className="h-4 w-4 text-leaf" />
            <span>Ideas</span>
          </button>
          <span className="text-xs font-bold text-leaf">
            Step {stepIndex + 1} of {totalSteps}
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-forest/70">
            <span className="truncate pr-2">{guide.title}</span>
            <span>{progressPct}%</span>
          </div>
          <div
            className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-mint"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-leaf transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {guide.safetyNote && stepIndex === 0 && (
        <SafetyAlert title="Before you start" message={guide.safetyNote} />
      )}

      {/* Current step card */}
      {currentStep && (
        <div className="animate-fade-up space-y-4 rounded-3xl border border-forest/10 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-leaf text-base font-extrabold text-white">
              {currentStep.stepNumber}
            </span>
            <h1 className="text-xl font-extrabold leading-snug text-forest sm:text-2xl">
              {currentStep.title}
            </h1>
          </div>

          <p className="text-base leading-relaxed text-forest/85">
            {currentStep.instruction}
          </p>

          {currentStep.warning && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-border bg-amber-soft px-4 py-3 text-sm text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="leading-relaxed">{currentStep.warning}</p>
            </div>
          )}

          {currentStep.tip && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-mint-soft px-4 py-3 text-sm text-forest-light">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
              <p className="leading-relaxed">
                <strong className="font-bold">Tip:</strong> {currentStep.tip}
              </p>
            </div>
          )}

          {/* Back / Next controls */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => {
                setStepIndex((i) => Math.max(0, i - 1));
                setChatError(null);
              }}
              className="flex min-h-13 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-forest/15 bg-cream px-4 text-sm font-bold text-forest transition hover:bg-mint-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            {stepIndex < totalSteps - 1 ? (
              <button
                type="button"
                onClick={() => {
                  setStepIndex((i) => Math.min(totalSteps - 1, i + 1));
                  setChatError(null);
                }}
                className="flex min-h-13 flex-[2] items-center justify-center gap-2 rounded-2xl bg-leaf px-4 text-sm font-extrabold text-white shadow-xs transition hover:bg-leaf-hover active:scale-[0.985]"
              >
                <span>Next step</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCompleted(true)}
                className="flex min-h-13 flex-[2] items-center justify-center gap-2 rounded-2xl bg-leaf px-4 text-sm font-extrabold text-white shadow-xs transition hover:bg-leaf-hover active:scale-[0.985]"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>I&apos;m done!</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Per-step question chat box */}
      <div className="space-y-3 rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-leaf" />
          <h2 className="text-base font-extrabold text-forest">
            Stuck on this step? Ask anything
          </h2>
        </div>

        {currentChat.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTION_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void askQuestion(chip)}
                className="rounded-full border border-forest/12 bg-cream px-3 py-1.5 text-xs font-semibold text-forest/80 transition hover:border-leaf hover:bg-mint-soft"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {currentChat.length > 0 && (
          <div className="space-y-2.5">
            {currentChat.map((entry, idx) => (
              <div
                key={`${entry.role}-${idx}`}
                className={
                  entry.role === "user"
                    ? "ml-8 rounded-2xl rounded-br-md bg-leaf px-4 py-2.5 text-sm text-white"
                    : entry.safetyAlert
                      ? "mr-4"
                      : "mr-6 rounded-2xl rounded-bl-md bg-mint-soft px-4 py-3 text-sm leading-relaxed text-forest"
                }
              >
                {entry.role === "assistant" && entry.safetyAlert ? (
                  <SafetyAlert
                    title="Safety reminder"
                    category={entry.hazardCategory}
                    message={entry.content}
                  />
                ) : (
                  entry.content
                )}
              </div>
            ))}
            {chatLoading && (
              <div className="mr-8 inline-flex items-center gap-2 rounded-2xl bg-cream px-4 py-2.5 text-xs font-semibold text-forest/65">
                <span className="h-2 w-2 animate-bounce rounded-full bg-leaf" />
                <span>Thinking...</span>
              </div>
            )}
          </div>
        )}

        {chatError && <ErrorBanner message={chatError} />}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askQuestion(question);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. I don't have glue, what else works?"
            className="min-h-12 flex-1 rounded-2xl border border-forest/15 bg-cream px-4 text-sm text-forest placeholder:text-forest/45 focus:border-leaf focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf/25"
          />
          <button
            type="submit"
            disabled={!question.trim() || chatLoading}
            className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-leaf px-4 text-white transition hover:bg-leaf-hover disabled:opacity-45"
            aria-label="Send question"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
