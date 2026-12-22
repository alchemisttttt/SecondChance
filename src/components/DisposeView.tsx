"use client";

import {
  ArrowLeft,
  CheckCircle2,
  HeartHandshake,
  Info,
  MapPinOff,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingLeaf } from "@/components/LoadingLeaf";
import { SafetyAlert } from "@/components/SafetyAlert";
import type { DisposeResponse } from "@/lib/schemas";

interface DisposeViewProps {
  objectName: string;
  country: string;
  result: DisposeResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onBack: () => void;
  onStartOver: () => void;
}

export function DisposeView({
  objectName,
  country,
  result,
  loading,
  error,
  onRetry,
  onBack,
  onStartOver,
}: DisposeViewProps) {
  return (
    <section className="animate-fade-up space-y-5 pb-10">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-forest/15 bg-white px-3.5 py-2 text-sm font-semibold text-forest hover:bg-mint-soft"
        >
          <ArrowLeft className="h-4 w-4 text-leaf" />
          <span>Back</span>
        </button>
        <span className="truncate text-xs font-semibold text-forest/65">
          {objectName} · {country}
        </span>
      </div>

      {loading && (
        <LoadingLeaf
          title="Checking how to dispose safely..."
          subtitle={`Tailoring bin and preparation steps for ${country}.`}
        />
      )}

      {!loading && error && (
        <ErrorBanner message={error} onRetry={onRetry} />
      )}

      {!loading && !error && result && (
        <div className="animate-fade-up space-y-4 rounded-3xl border border-forest/10 bg-white p-5 shadow-sm sm:p-6">
          {result.reusableNote && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-mint-soft px-4 py-3 text-sm text-forest-light">
              <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
              <p className="leading-relaxed">{result.reusableNote}</p>
            </div>
          )}

          {result.safetyWarning && (
            <SafetyAlert
              category={result.hazardCategory}
              message={result.safetyWarning}
            />
          )}

          <div className="rounded-2xl border border-forest/10 bg-cream p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest/55">
              <Trash2 className="h-4 w-4 text-leaf" />
              <span>Where it goes</span>
            </div>
            <h1 className="mt-1.5 text-xl font-extrabold text-forest">
              {result.binOrPoint}
            </h1>
          </div>

          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-forest/60">
              How to prepare it
            </h2>
            <ol className="mt-3 space-y-2.5">
              {result.preparationSteps.map((step, i) => (
                <li
                  key={`${i}-${step}`}
                  className="flex items-start gap-3 rounded-2xl bg-cream/80 px-4 py-3 text-sm leading-relaxed text-forest"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf text-xs font-extrabold text-white">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-2 rounded-2xl border border-forest/10 bg-mint-soft/70 p-4 text-xs leading-relaxed text-forest/80">
            <p className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
              <span>{result.countryReminder}</span>
            </p>
            <p className="flex items-start gap-2">
              <MapPinOff className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
              <span>
                {result.searchTip} (We never invent street addresses or
                recycling center locations.)
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onStartOver}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-leaf px-5 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-leaf-hover active:scale-[0.985]"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>Got it — check another object</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-forest/15 bg-white px-4 text-sm font-bold text-forest/80 hover:bg-cream"
          >
            <RotateCcw className="h-4 w-4 text-leaf" />
            <span>Back to choice</span>
          </button>
        </div>
      )}
    </section>
  );
}
