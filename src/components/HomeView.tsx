"use client";

import { useRef, useState } from "react";
import {
  Camera,
  ImageUp,
  Leaf,
  Recycle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ErrorBanner } from "@/components/ErrorBanner";
import {
  loadSampleImage,
  prepareImageFile,
  type PreparedImage,
} from "@/lib/image";

interface HomeViewProps {
  onImageReady: (image: PreparedImage) => void;
}

export function HomeView({ onImageReady }: HomeViewProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Reset input so choosing the same photo again triggers onChange
    e.target.value = "";
    if (!file) return;

    setError(null);
    setBusy(true);
    try {
      const prepared = await prepareImageFile(file);
      onImageReady(prepared);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not read that photo. Please try another one."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleTrySample() {
    setError(null);
    setBusy(true);
    try {
      const sample = await loadSampleImage();
      onImageReady(sample);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't load the sample object. Please upload a photo instead."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="animate-fade-up flex flex-col items-center pt-4 pb-10 text-center sm:pt-8">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-mint px-3.5 py-1.5 text-xs font-bold text-forest-light">
        <Leaf className="h-3.5 w-3.5" />
        <span>Reuse, recycle, or dispose safely</span>
      </div>

      <h1 className="max-w-md text-3xl font-extrabold tracking-tight text-forest sm:text-4xl">
        Give everyday objects a{" "}
        <span className="text-leaf">second chance</span>
      </h1>

      <p className="mt-3 max-w-md text-base leading-relaxed text-forest/75">
        Show us an item you don&apos;t know what to do with. We&apos;ll help you
        decide whether to transform, recycle, donate, or safely toss it—and
        guide you step by step.
      </p>

      {/* Hidden native inputs for camera capture and file upload */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Take a photo with your camera"
      />
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload a photo from your device"
      />

      {/* Main action card */}
      <div className="mt-7 w-full max-w-md rounded-3xl border border-forest/10 bg-white p-5 shadow-sm sm:p-6">
        <button
          type="button"
          disabled={busy}
          onClick={() => setShowPicker((prev) => !prev)}
          className="group flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-2xl bg-leaf px-6 py-5 text-white shadow-md transition hover:bg-leaf-hover active:scale-[0.985] disabled:cursor-wait disabled:opacity-70"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 transition group-hover:scale-105">
            <Camera className="h-6 w-6" strokeWidth={2.2} />
          </span>
          <span className="text-xl font-extrabold tracking-tight">
            Show me your object
          </span>
          <span className="text-xs font-medium text-white/85">
            Take a photo or upload one
          </span>
        </button>

        {showPicker && (
          <div className="animate-fade-up mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => cameraInputRef.current?.click()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-leaf/25 bg-mint-soft px-3 py-3 text-sm font-bold text-forest transition hover:bg-mint active:scale-[0.98] disabled:opacity-60"
            >
              <Camera className="h-4 w-4 text-leaf" />
              <span>Take photo</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => uploadInputRef.current?.click()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-forest/15 bg-cream px-3 py-3 text-sm font-bold text-forest transition hover:bg-mint-soft active:scale-[0.98] disabled:opacity-60"
            >
              <ImageUp className="h-4 w-4 text-leaf" />
              <span>Upload photo</span>
            </button>
          </div>
        )}

        <div className="my-4 flex items-center gap-3">
          <span className="h-px flex-1 bg-forest/10" />
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/45">
            or test quickly
          </span>
          <span className="h-px flex-1 bg-forest/10" />
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleTrySample}
          className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-forest/15 bg-cream px-3.5 py-2.5 text-left transition hover:border-leaf/40 hover:bg-mint-soft active:scale-[0.985] disabled:opacity-60"
        >
          <img
            src="/sample-glass-jar.jpg"
            alt="Sample empty glass jam jar"
            className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-forest/10"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-sm font-bold text-forest">
              <Sparkles className="h-4 w-4 shrink-0 text-leaf" />
              <span>Try a sample object</span>
            </div>
            <p className="truncate text-xs text-forest/65">
              Empty glass jam jar with metal lid
            </p>
          </div>
        </button>

        {error && (
          <div className="mt-4 text-left">
            <ErrorBanner message={error} />
          </div>
        )}

        {/* Privacy notice requested by user */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-mint-soft/80 px-3.5 py-3 text-left text-xs leading-relaxed text-forest/75">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
          <p>
            <strong className="font-semibold text-forest">Privacy note:</strong>{" "}
            SecondChance doesn&apos;t save your photos. They are sent to
            Google&apos;s Gemini to identify the object, and Google may use them
            to improve its products. Please don&apos;t include people or
            personal information.
          </p>
        </div>
      </div>

      {/* Simple 3-step visual strip */}
      <div className="mt-7 grid w-full max-w-md grid-cols-3 gap-2.5 text-left">
        {[
          { icon: Camera, label: "1. Snap", desc: "Show any object" },
          { icon: Recycle, label: "2. Decide", desc: "New life or toss" },
          { icon: Sparkles, label: "3. Finish", desc: "Guided steps" },
        ].map(({ icon: Icon, label, desc }) => (
          <div
            key={label}
            className="rounded-2xl border border-forest/8 bg-white/75 p-3"
          >
            <Icon className="h-4 w-4 text-leaf" />
            <p className="mt-1.5 text-xs font-bold text-forest">{label}</p>
            <p className="text-[11px] text-forest/60">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
