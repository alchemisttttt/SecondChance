"use client";

import { useState } from "react";
import {
  Camera,
  Check,
  HelpCircle,
  Pencil,
  Send,
  Sparkles,
} from "lucide-react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingLeaf } from "@/components/LoadingLeaf";
import { SafetyAlert } from "@/components/SafetyAlert";
import type { PreparedImage } from "@/lib/image";
import { detectRestrictedHazard } from "@/lib/safety";
import type { ConfirmedObject, IdentifyResponse } from "@/lib/schemas";

interface IdentifyViewProps {
  image: PreparedImage;
  result: IdentifyResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onRetake: () => void;
  onClarify: (answer: string, previousQuestion: string) => void;
  onConfirm: (obj: Omit<ConfirmedObject, "country">) => void;
}

export function IdentifyView({
  image,
  result,
  loading,
  error,
  onRetry,
  onRetake,
  onClarify,
  onConfirm,
}: IdentifyViewProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(result?.objectName || "");
  const [draftMaterial, setDraftMaterial] = useState(result?.material || "");
  const [draftCondition, setDraftCondition] = useState(result?.condition || "");
  const [clarifyInput, setClarifyInput] = useState("");

  function openEditor() {
    setDraftName(result?.objectName || "");
    setDraftMaterial(result?.material || "");
    setDraftCondition(result?.condition || "");
    setEditing(true);
  }

  function handleSaveAndConfirm(e: React.FormEvent) {
    e.preventDefault();
    const name = draftName.trim();
    if (!name) return;
    const mat = draftMaterial.trim() || "Unknown material";
    const cond = draftCondition.trim() || "Not specified";
    const manualHazard = detectRestrictedHazard(`${name} ${mat}`);
    const isHazard = Boolean(manualHazard || result?.isHazard);
    onConfirm({
      objectName: name,
      material: mat,
      condition: cond,
      isHazard,
      hazardCategory: manualHazard ?? result?.hazardCategory ?? null,
      safetyWarning: result?.safetyWarning ?? null,
    });
  }

  function handleClarifySubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = clarifyInput.trim();
    if (!trimmed) return;
    setClarifyInput("");
    onClarify(trimmed, result?.question || "What is this object?");
  }

  return (
    <section className="animate-fade-up space-y-5 pb-10">
      {/* Photo preview card */}
      <div className="overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-sm">
        <div className="relative max-h-72 w-full overflow-hidden bg-sand">
          <img
            src={image.dataUrl}
            alt="Your object"
            className="h-64 w-full object-contain sm:h-72"
          />
          {image.isSample && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-forest/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
              <Sparkles className="h-3 w-3" />
              Sample object
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-forest/10 px-4 py-2.5 text-xs text-forest/65">
          <span>Not stored — analyzed in memory only</span>
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-1 font-bold text-leaf hover:underline"
          >
            <Camera className="h-3.5 w-3.5" />
            Change photo
          </button>
        </div>
      </div>

      {loading && (
        <LoadingLeaf
          title="Taking a close look..."
          subtitle="Identifying your object, its material, condition, and checking if there are any safety warnings."
        />
      )}

      {!loading && error && (
        <ErrorBanner
          message={error}
          onRetry={onRetry}
          retryLabel="Try identifying again"
        />
      )}

      {!loading && !error && result && result.status === "no_object" && (
        <div className="animate-fade-up space-y-4 rounded-3xl border border-forest/10 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-soft text-amber-700">
            <HelpCircle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-extrabold text-forest">
            We couldn&apos;t spot a clear object
          </h2>
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-forest/75">
            {result.note ||
              "Try taking a brighter, closer photo with a single object in the center and no people in frame."}
          </p>
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-leaf px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-leaf-hover active:scale-[0.985]"
          >
            <Camera className="h-5 w-5" />
            <span>Take or upload another photo</span>
          </button>
        </div>
      )}

      {!loading && !error && result && result.status === "unsure" && !editing && (
        <div className="animate-fade-up space-y-4 rounded-3xl border border-forest/10 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-mint text-leaf">
              <HelpCircle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-forest">
                Quick question before I guess
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-forest/80">
                {result.question ||
                  "I'm not completely sure what this object is made of. Can you help clarify?"}
              </p>
            </div>
          </div>

          {result.options.length > 0 && (
            <div className="grid gap-2">
              {result.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() =>
                    onClarify(
                      opt,
                      result.question || "What is this object?"
                    )
                  }
                  className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-forest/15 bg-cream px-4 py-3 text-left text-sm font-semibold text-forest transition hover:border-leaf hover:bg-mint-soft active:scale-[0.99]"
                >
                  <span>{opt}</span>
                  <Send className="h-4 w-4 text-leaf" />
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleClarifySubmit} className="flex gap-2">
            <input
              type="text"
              value={clarifyInput}
              onChange={(e) => setClarifyInput(e.target.value)}
              placeholder="Or type your answer..."
              className="min-h-12 flex-1 rounded-2xl border border-forest/15 bg-white px-4 text-sm text-forest placeholder:text-forest/45 focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/25"
            />
            <button
              type="submit"
              disabled={!clarifyInput.trim()}
              className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-leaf px-4 text-sm font-bold text-white transition hover:bg-leaf-hover disabled:opacity-45"
              aria-label="Send answer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          <div className="flex items-center justify-between border-t border-forest/10 pt-3 text-xs">
            <button
              type="button"
              onClick={openEditor}
              className="font-bold text-leaf hover:underline"
            >
              I&apos;ll type the object name myself
            </button>
            <button
              type="button"
              onClick={onRetake}
              className="font-semibold text-forest/60 hover:text-forest"
            >
              New photo
            </button>
          </div>
        </div>
      )}

      {!loading &&
        !error &&
        result &&
        (result.status === "identified" || editing) && (
          <div className="animate-fade-up space-y-4 rounded-3xl border border-forest/10 bg-white p-5 shadow-sm sm:p-6">
            {!editing ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-leaf">
                      We spotted
                    </span>
                    <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight text-forest">
                      {result.objectName}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={openEditor}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-forest/15 px-3 py-2 text-xs font-bold text-forest transition hover:bg-mint-soft"
                  >
                    <Pencil className="h-3.5 w-3.5 text-leaf" />
                    <span>Edit</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="rounded-2xl bg-cream px-4 py-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-forest/50">
                      Material
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-forest">
                      {result.material || "Not specified"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-cream px-4 py-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-forest/50">
                      Condition
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-forest">
                      {result.condition || "Not specified"}
                    </p>
                  </div>
                </div>

                {result.note && (
                  <p className="text-sm leading-relaxed text-forest/75">
                    {result.note}
                  </p>
                )}

                {result.isHazard && (
                  <SafetyAlert
                    category={result.hazardCategory}
                    message={
                      result.safetyWarning ||
                      "This looks like a restricted hazardous item. We won't suggest DIY projects—we'll guide you to a proper collection point instead."
                    }
                  />
                )}

                <div className="flex flex-col gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onConfirm({
                        objectName: result.objectName,
                        material: result.material || "Unknown material",
                        condition: result.condition || "Not specified",
                        isHazard: result.isHazard,
                        hazardCategory: result.hazardCategory,
                        safetyWarning: result.safetyWarning,
                      })
                    }
                    className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-leaf px-5 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-leaf-hover active:scale-[0.985]"
                  >
                    <Check className="h-5 w-5" strokeWidth={2.5} />
                    <span>Yes, that&apos;s right</span>
                  </button>
                  <button
                    type="button"
                    onClick={openEditor}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-forest/15 bg-cream px-5 py-3 text-sm font-bold text-forest transition hover:bg-mint-soft active:scale-[0.985]"
                  >
                    <Pencil className="h-4 w-4 text-leaf" />
                    <span>Correct details</span>
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSaveAndConfirm} className="space-y-4">
                <h2 className="text-xl font-extrabold text-forest">
                  Correct the details
                </h2>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-forest/65">
                    Object name
                  </label>
                  <input
                    type="text"
                    required
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="e.g. Empty glass jam jar"
                    className="min-h-12 w-full rounded-2xl border border-forest/15 bg-cream px-4 text-sm font-medium text-forest focus:border-leaf focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf/25"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-forest/65">
                    Material
                  </label>
                  <input
                    type="text"
                    value={draftMaterial}
                    onChange={(e) => setDraftMaterial(e.target.value)}
                    placeholder="e.g. Clear glass with metal lid"
                    className="min-h-12 w-full rounded-2xl border border-forest/15 bg-cream px-4 text-sm font-medium text-forest focus:border-leaf focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf/25"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-forest/65">
                    Condition
                  </label>
                  <input
                    type="text"
                    value={draftCondition}
                    onChange={(e) => setDraftCondition(e.target.value)}
                    placeholder="e.g. Clean, intact, slightly rusty lid"
                    className="min-h-12 w-full rounded-2xl border border-forest/15 bg-cream px-4 text-sm font-medium text-forest focus:border-leaf focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf/25"
                  />
                </div>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="min-h-12 flex-1 rounded-2xl border border-forest/15 bg-white px-4 text-sm font-bold text-forest transition hover:bg-cream"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!draftName.trim()}
                    className="min-h-12 flex-[2] rounded-2xl bg-leaf px-4 text-sm font-extrabold text-white transition hover:bg-leaf-hover disabled:opacity-50"
                  >
                    Save & continue
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
    </section>
  );
}
