"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorBanner({
  message,
  onRetry,
  retryLabel = "Try again",
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="animate-fade-up rounded-2xl border border-danger-border bg-danger-soft p-4 text-red-950"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
        <div className="flex-1 space-y-2">
          <p className="text-sm font-semibold leading-snug">{message}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-red-900 shadow-xs ring-1 ring-red-200 transition hover:bg-red-50 active:scale-[0.98]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>{retryLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
