"use client";

import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { ChooseView } from "@/components/ChooseView";
import { DisposeView } from "@/components/DisposeView";
import { GuideView } from "@/components/GuideView";
import { HomeView } from "@/components/HomeView";
import { IdentifyView } from "@/components/IdentifyView";
import { NewLifeView } from "@/components/NewLifeView";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";
import type { PreparedImage } from "@/lib/image";
import type {
  ConfirmedObject,
  DisposeResponse,
  Idea,
  IdentifyResponse,
  IdeasResponse,
  StepsResponse,
} from "@/lib/schemas";

type Stage = "home" | "identify" | "choose" | "new_life" | "guide" | "dispose";

export default function Page() {
  const [stage, setStage] = useState<Stage>("home");
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [country, setCountry] = useState<string>("");

  // Identify state
  const [identifyResult, setIdentifyResult] = useState<IdentifyResponse | null>(
    null
  );
  const [identifyLoading, setIdentifyLoading] = useState(false);
  const [identifyError, setIdentifyError] = useState<string | null>(null);

  // Confirmed object
  const [confirmedObject, setConfirmedObject] = useState<Omit<
    ConfirmedObject,
    "country"
  > | null>(null);

  // New Life (ideas) state
  const [ideasResult, setIdeasResult] = useState<IdeasResponse | null>(null);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);

  // Guide (steps) state
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
  const [guideResult, setGuideResult] = useState<StepsResponse | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);
  const [guideError, setGuideError] = useState<string | null>(null);

  // Dispose state
  const [disposeResult, setDisposeResult] = useState<DisposeResponse | null>(
    null
  );
  const [disposeLoading, setDisposeLoading] = useState(false);
  const [disposeError, setDisposeError] = useState<string | null>(null);

  async function runIdentify(
    targetImage: PreparedImage,
    clarification?: { userAnswer: string; previousQuestion: string }
  ) {
    setIdentifyLoading(true);
    setIdentifyError(null);
    try {
      const res = await fetchWithTimeout("/api/identify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: targetImage.base64,
          mimeType: targetImage.mimeType,
          userAnswer: clarification?.userAnswer,
          previousQuestion: clarification?.previousQuestion,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.error ||
            `We couldn't identify that photo right now (HTTP ${res.status}). Please try again.`
        );
      }
      setIdentifyResult(data as IdentifyResponse);
    } catch (err) {
      setIdentifyError(
        err instanceof Error
          ? err.message
          : "Network error while identifying your object. Please try again."
      );
    } finally {
      setIdentifyLoading(false);
    }
  }

  async function runIdeas(
    obj: Omit<ConfirmedObject, "country">,
    chosenCountry: string
  ) {
    setIdeasLoading(true);
    setIdeasError(null);
    try {
      const res = await fetchWithTimeout("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objectName: obj.objectName,
          material: obj.material,
          condition: obj.condition,
          country: chosenCountry,
          isHazard: obj.isHazard,
          hazardCategory: obj.hazardCategory,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.error || "We couldn't generate ideas right now. Please try again."
        );
      }
      setIdeasResult(data as IdeasResponse);
    } catch (err) {
      setIdeasError(
        err instanceof Error
          ? err.message
          : "Network error while finding ideas. Please try again."
      );
    } finally {
      setIdeasLoading(false);
    }
  }

  async function runSteps(
    obj: Omit<ConfirmedObject, "country">,
    chosenCountry: string,
    idea: Idea
  ) {
    setGuideLoading(true);
    setGuideError(null);
    try {
      const res = await fetchWithTimeout("/api/steps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objectName: obj.objectName,
          material: obj.material,
          condition: obj.condition,
          country: chosenCountry,
          ideaTitle: idea.title,
          ideaType: idea.type,
          ideaDescription: idea.shortDescription,
          materials: idea.materials,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.error || "We couldn't create the step guide right now."
        );
      }
      setGuideResult(data as StepsResponse);
    } catch (err) {
      setGuideError(
        err instanceof Error
          ? err.message
          : "Network error while building your guide. Please try again."
      );
    } finally {
      setGuideLoading(false);
    }
  }

  async function runDispose(
    obj: Omit<ConfirmedObject, "country">,
    chosenCountry: string
  ) {
    setDisposeLoading(true);
    setDisposeError(null);
    try {
      const res = await fetchWithTimeout("/api/dispose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objectName: obj.objectName,
          material: obj.material,
          condition: obj.condition,
          country: chosenCountry,
          isHazard: obj.isHazard,
          hazardCategory: obj.hazardCategory,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.error || "We couldn't load disposal instructions right now."
        );
      }
      setDisposeResult(data as DisposeResponse);
    } catch (err) {
      setDisposeError(
        err instanceof Error
          ? err.message
          : "Network error while checking disposal rules. Please try again."
      );
    } finally {
      setDisposeLoading(false);
    }
  }

  function handleImageReady(nextImage: PreparedImage) {
    setImage(nextImage);
    setIdentifyResult(null);
    setConfirmedObject(null);
    setIdeasResult(null);
    setSelectedIdea(null);
    setGuideResult(null);
    setDisposeResult(null);
    setStage("identify");
    void runIdentify(nextImage);
  }

  function handleReset() {
    setStage("home");
    setImage(null);
    setIdentifyResult(null);
    setIdentifyError(null);
    setIdentifyLoading(false);
    setConfirmedObject(null);
    setIdeasResult(null);
    setIdeasError(null);
    setSelectedIdea(null);
    setGuideResult(null);
    setGuideError(null);
    setDisposeResult(null);
    setDisposeError(null);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader showReset={stage !== "home"} onReset={handleReset} />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
        {stage === "home" && <HomeView onImageReady={handleImageReady} />}

        {stage === "identify" && image && (
          <IdentifyView
            image={image}
            result={identifyResult}
            loading={identifyLoading}
            error={identifyError}
            onRetry={() => void runIdentify(image)}
            onRetake={handleReset}
            onClarify={(userAnswer, previousQuestion) =>
              void runIdentify(image, { userAnswer, previousQuestion })
            }
            onConfirm={(obj) => {
              setConfirmedObject(obj);
              setStage("choose");
            }}
          />
        )}

        {stage === "choose" && confirmedObject && (
          <ChooseView
            object={confirmedObject}
            country={country}
            onCountryChange={setCountry}
            onBack={() => setStage("identify")}
            onChooseNewLife={(chosenCountry) => {
              setCountry(chosenCountry);
              setIdeasResult(null);
              setStage("new_life");
              void runIdeas(confirmedObject, chosenCountry);
            }}
            onChooseDispose={(chosenCountry) => {
              setCountry(chosenCountry);
              setDisposeResult(null);
              setStage("dispose");
              void runDispose(confirmedObject, chosenCountry);
            }}
          />
        )}

        {stage === "new_life" && confirmedObject && (
          <NewLifeView
            objectName={confirmedObject.objectName}
            country={country}
            result={ideasResult}
            loading={ideasLoading}
            error={ideasError}
            onRetry={() => void runIdeas(confirmedObject, country)}
            onBack={() => setStage("choose")}
            onPickIdea={(idea) => {
              setSelectedIdea(idea);
              setGuideResult(null);
              setStage("guide");
              void runSteps(confirmedObject, country, idea);
            }}
            onSwitchToDispose={() => {
              setDisposeResult(null);
              setStage("dispose");
              void runDispose(confirmedObject, country);
            }}
          />
        )}

        {stage === "guide" && confirmedObject && selectedIdea && (
          <GuideView
            objectName={confirmedObject.objectName}
            country={country}
            idea={selectedIdea}
            guide={guideResult}
            loading={guideLoading}
            error={guideError}
            onRetry={() => void runSteps(confirmedObject, country, selectedIdea)}
            onBackToIdeas={() => setStage("new_life")}
            onStartOver={handleReset}
          />
        )}

        {stage === "dispose" && confirmedObject && (
          <DisposeView
            objectName={confirmedObject.objectName}
            country={country}
            result={disposeResult}
            loading={disposeLoading}
            error={disposeError}
            onRetry={() => void runDispose(confirmedObject, country)}
            onBack={() => setStage("choose")}
            onStartOver={handleReset}
          />
        )}
      </main>
    </div>
  );
}
