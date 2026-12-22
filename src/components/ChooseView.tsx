"use client";

import { useState } from "react";
import { Globe2, HeartHandshake, Leaf, Recycle, ShieldAlert, Trash2 } from "lucide-react";
import { SafetyAlert } from "@/components/SafetyAlert";
import { POPULAR_COUNTRIES } from "@/lib/safety";
import type { ConfirmedObject } from "@/lib/schemas";

interface ChooseViewProps {
  object: Omit<ConfirmedObject, "country">;
  country: string;
  onCountryChange: (country: string) => void;
  onChooseNewLife: (country: string) => void;
  onChooseDispose: (country: string) => void;
  onBack: () => void;
}

export function ChooseView({
  object,
  country,
  onCountryChange,
  onChooseNewLife,
  onChooseDispose,
  onBack,
}: ChooseViewProps) {
  const isPreset = POPULAR_COUNTRIES.includes(
    country as (typeof POPULAR_COUNTRIES)[number]
  );
  const [selectedPreset, setSelectedPreset] = useState(
    country ? (isPreset ? country : "Other") : ""
  );
  const [customCountry, setCustomCountry] = useState(
    country && !isPreset ? country : ""
  );
  const [countryError, setCountryError] = useState(false);

  const effectiveCountry =
    selectedPreset === "Other" ? customCountry.trim() : selectedPreset;

  function handlePresetChange(val: string) {
    setSelectedPreset(val);
    setCountryError(false);
    if (val !== "Other") {
      onCountryChange(val);
    } else {
      onCountryChange(customCountry.trim());
    }
  }

  function handleCustomChange(val: string) {
    setCustomCountry(val);
    setCountryError(false);
    onCountryChange(val.trim());
  }

  function ensureCountry(): string | null {
    if (!effectiveCountry) {
      setCountryError(true);
      return null;
    }
    setCountryError(false);
    return effectiveCountry;
  }

  return (
    <section className="animate-fade-up space-y-5 pb-10">
      {/* Confirmed object summary */}
      <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-leaf">
              Ready to decide
            </span>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-forest">
              {object.objectName}
            </h1>
            <p className="mt-1 text-sm text-forest/70">
              {object.material} · {object.condition}
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="min-h-9 shrink-0 rounded-xl border border-forest/15 px-3 py-1.5 text-xs font-bold text-forest/80 hover:bg-mint-soft"
          >
            Edit
          </button>
        </div>

        {object.isHazard && (
          <div className="mt-4">
            <SafetyAlert
              category={object.hazardCategory}
              message={
                object.safetyWarning ||
                "This item is on our restricted safety list, so we won't suggest DIY projects. Choose safe disposal below to see proper collection-point guidance."
              }
            />
          </div>
        )}
      </div>

      {/* Country picker (recycling rules differ by place) */}
      <div className="rounded-3xl border border-forest/10 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-forest">
          <Globe2 className="h-5 w-5 text-leaf" />
          <label
            htmlFor="country-select"
            className="text-base font-extrabold"
          >
            Which country are you in?
          </label>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-forest/65">
          Recycling and disposal rules differ by place. We&apos;ll tailor our
          guidance and remind you to check local rules (we never invent
          addresses).
        </p>

        <select
          id="country-select"
          value={selectedPreset}
          onChange={(e) => handlePresetChange(e.target.value)}
          className={`mt-3 min-h-12 w-full rounded-2xl border bg-cream px-4 text-sm font-semibold text-forest focus:border-leaf focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf/25 ${
            countryError ? "border-red-400 ring-2 ring-red-200" : "border-forest/15"
          }`}
        >
          <option value="">Select your country...</option>
          {POPULAR_COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {selectedPreset === "Other" && (
          <input
            type="text"
            value={customCountry}
            onChange={(e) => handleCustomChange(e.target.value)}
            placeholder="Type your country name"
            className="mt-2.5 min-h-12 w-full rounded-2xl border border-forest/15 bg-cream px-4 text-sm font-medium text-forest focus:border-leaf focus:bg-white focus:outline-none focus:ring-2 focus:ring-leaf/25"
          />
        )}

        {countryError && (
          <p className="mt-2 text-xs font-semibold text-red-700">
            Please pick your country first so our recycling tips fit your area.
          </p>
        )}
      </div>

      {/* Main two choices */}
      <div className="space-y-3">
        {!object.isHazard ? (
          <>
            <button
              type="button"
              onClick={() => {
                const c = ensureCountry();
                if (c) onChooseNewLife(c);
              }}
              className="group flex min-h-24 w-full items-center gap-4 rounded-3xl bg-leaf p-5 text-left text-white shadow-md transition hover:bg-leaf-hover active:scale-[0.985]"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 transition group-hover:scale-105">
                <Leaf className="h-7 w-7" strokeWidth={2.2} />
              </span>
              <div className="min-w-0 flex-1">
                <span className="block text-xl font-extrabold tracking-tight">
                  Give it a new life
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-medium text-white/85">
                  <span className="inline-flex items-center gap-1">
                    <Recycle className="h-3.5 w-3.5" /> Transform or recycle
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <HeartHandshake className="h-3.5 w-3.5" /> Donate
                  </span>
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                const c = ensureCountry();
                if (c) onChooseDispose(c);
              }}
              className="flex min-h-20 w-full items-center gap-4 rounded-3xl border border-forest/15 bg-white p-5 text-left text-forest shadow-sm transition hover:border-forest/30 hover:bg-sand/60 active:scale-[0.985]"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sand text-bark">
                <Trash2 className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="block text-lg font-extrabold">
                  Throw it away
                </span>
                <span className="mt-0.5 block text-xs text-forest/65">
                  Learn how to prepare it and which bin or collection point to use
                </span>
              </div>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              const c = ensureCountry();
              if (c) onChooseDispose(c);
            }}
            className="flex min-h-24 w-full items-center gap-4 rounded-3xl bg-amber-600 p-5 text-left text-white shadow-md transition hover:bg-amber-700 active:scale-[0.985]"
          >
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <ShieldAlert className="h-7 w-7" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-xl font-extrabold tracking-tight">
                See safe disposal steps
              </span>
              <span className="mt-0.5 block text-xs font-medium text-white/90">
                No DIY projects are allowed for this item category
              </span>
            </div>
          </button>
        )}
      </div>
    </section>
  );
}
