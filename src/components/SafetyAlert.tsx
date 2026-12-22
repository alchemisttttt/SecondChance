"use client";

import { ShieldAlert } from "lucide-react";

interface SafetyAlertProps {
  title?: string;
  category?: string | null;
  message: string;
}

export function SafetyAlert({
  title = "Safety notice — no DIY projects",
  category,
  message,
}: SafetyAlertProps) {
  return (
    <div
      role="alert"
      className="animate-fade-up rounded-2xl border-2 border-amber-border bg-amber-soft p-4 text-amber-950 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-800">
          <ShieldAlert className="h-5 w-5" />
        </span>
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-amber-950">{title}</h3>
            {category && (
              <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-xs font-bold capitalize text-amber-900">
                {category}
              </span>
            )}
          </div>
          <p className="text-sm leading-relaxed text-amber-950/90">{message}</p>
        </div>
      </div>
    </div>
  );
}
