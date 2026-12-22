"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  HeartHandshake,
  Info,
  Recycle,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { LoadingLeaf } from "@/components/LoadingLeaf";
import { SafetyAlert } from "@/components/SafetyAlert";
import type { Idea, IdeasResponse, PhotoResult } from "@/lib/schemas";

interface NewLifeViewProps {
  objectName: string;
  country: string;
  result: IdeasResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onBack: () => void;
  onPickIdea: (idea: Idea) => void;
  onSwitchToDispose: () => void;
}

const TYPE_META = {
  transform: {
    label: "Transform",
    icon: Sparkles,
    badgeClass: "bg-mint text-forest-light",
    fallbackBg: "from-mint to-mint-soft text-leaf",
  },
  recycle: {
    label: "Recycle",
    icon: Recycle,
    badgeClass: "bg-emerald-100 text-emerald-900",
    fallbackBg: "from-emerald-100 to-mint-soft text-emerald-700",
  },
  donate: {
    label: "Donate",
    icon: HeartHandshake,
    badgeClass: "bg-sand text-bark",
    fallbackBg: "from-sand to-cream text-bark",
  },
} as const;

function IdeaPhoto({ idea }: { idea: Idea }) {
  const [photo, setPhoto] = useState<PhotoResult | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const meta = TYPE_META[idea.type];
  const Icon = meta.icon;

  useEffect(() => {
    let cancelled = false;
    const query = idea.photoQuery || idea.title;
    fetch(`/api/photo?q=${encodeURIComponent(query)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PhotoResult | null) => {
        if (!cancelled && data) setPhoto(data);
      })
      .catch(() => {
        if (!cancelled) setImgFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [idea.photoQuery, idea.title]);

  const showImage = Boolean(photo?.url && !photo.fallback && !imgFailed);

  return (
    <div className="relative h-44 w-full overflow-hidden bg-sand">
      {showImage && photo?.url ? (
        <>
          <img
            src={photo.url}
            alt={photo.alt || `Example photo for ${idea.title}`}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <span className="absolute top-2.5 left-2.5 rounded-full bg-forest/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
            Example photo
          </span>
          <a
            href={photo.pixabayUrl || "https://pixabay.com/"}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute right-2 bottom-2 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-white/95 backdrop-blur-xs hover:bg-black/75"
          >
            Image via Pixabay{photo.author ? ` · ${photo.author}` : ""}
          </a>
        </>
      ) : (
        <div
          className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br ${meta.fallbackBg}`}
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 shadow-xs">
            <Icon className="h-7 w-7" />
          </span>
          <span className="text-[11px] font-semibold opacity-75">
            {meta.label} idea
          </span>
        </div>
      )}
    </div>
  );
}

export function NewLifeView({
  objectName,
  country,
  result,
  loading,
  error,
  onRetry,
  onBack,
  onPickIdea,
  onSwitchToDispose,
}: NewLifeViewProps) {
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
          title="Checking if a new life makes sense..."
          subtitle="First making sure it's safe and worthwhile—then finding 3 practical ideas."
        />
      )}

      {!loading && error && (
        <ErrorBanner message={error} onRetry={onRetry} />
      )}

      {!loading && !error && result && (!result.safe || !result.worthwhile || result.ideas.length === 0) && (
        <div className="animate-fade-up space-y-4 rounded-3xl border border-forest/10 bg-white p-5 shadow-sm sm:p-6">
          <SafetyAlert
            title={
              result.safe
                ? result.verdictTitle || "Honestly, it's better to dispose of this"
                : result.verdictTitle || "Not safe for DIY projects"
            }
            category={result.hazardCategory}
            message={result.reason}
          />

          {result.disposalSummary && (
            <div className="rounded-2xl bg-cream p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-forest/55">
                What to do instead
              </p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-forest">
                {result.disposalSummary}
              </p>
            </div>
          )}

          <p className="flex items-start gap-2 rounded-2xl bg-mint-soft px-3.5 py-3 text-xs leading-relaxed text-forest/75">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
            <span>{result.countryReminder}</span>
          </p>

          <button
            type="button"
            onClick={onSwitchToDispose}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-leaf px-5 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-leaf-hover active:scale-[0.985]"
          >
            <Trash2 className="h-5 w-5" />
            <span>Show full disposal steps</span>
          </button>
        </div>
      )}

      {!loading && !error && result && result.safe && result.worthwhile && result.ideas.length > 0 && (
        <>
          <div className="rounded-3xl border border-leaf/20 bg-mint-soft p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-leaf">
              Honest check
            </span>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-forest">
              {result.verdictTitle || "Yes, this is worth a second chance!"}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-forest/80">
              {result.reason}
            </p>
          </div>

          <div className="space-y-4">
            {result.ideas.map((idea) => {
              const meta = TYPE_META[idea.type];
              return (
                <article
                  key={idea.id}
                  className="overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-sm transition hover:border-leaf/40"
                >
                  <IdeaPhoto idea={idea} />

                  <div className="space-y-3 p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-forest/80">
                        <Wrench className="h-3 w-3 text-leaf" />
                        {idea.difficulty}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-forest/80">
                        <Clock className="h-3 w-3 text-leaf" />
                        {idea.timeEstimate}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-xl font-extrabold text-forest">
                        {idea.title}
                      </h2>
                      <p className="mt-1 text-sm leading-relaxed text-forest/75">
                        {idea.shortDescription}
                      </p>
                    </div>

                    {idea.materials.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-forest/50">
                          You&apos;ll need
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {idea.materials.map((mat) => (
                            <span
                              key={mat}
                              className="rounded-lg bg-cream px-2.5 py-1 text-xs font-medium text-forest/85 ring-1 ring-forest/10"
                            >
                              {mat}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onPickIdea(idea)}
                      className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-leaf px-5 py-3 text-sm font-extrabold text-white shadow-xs transition hover:bg-leaf-hover active:scale-[0.985]"
                    >
                      <span>Guide me through this</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="flex items-start gap-2 rounded-2xl border border-forest/10 bg-white px-4 py-3 text-xs leading-relaxed text-forest/70">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
            <span>
              {result.countryReminder} Example photos are sourced from{" "}
              <a
                href="https://pixabay.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-leaf underline"
              >
                Pixabay
              </a>{" "}
              for inspiration.
            </span>
          </p>
        </>
      )}
    </section>
  );
}
