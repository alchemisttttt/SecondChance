"use client";

import { Leaf } from "lucide-react";

interface LoadingLeafProps {
  title: string;
  subtitle?: string;
}

export function LoadingLeaf({ title, subtitle }: LoadingLeafProps) {
  return (
    <div
      className="animate-fade-up flex flex-col items-center justify-center rounded-3xl border border-forest/10 bg-white px-6 py-12 text-center shadow-sm"
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-5 flex h-20 w-20 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-mint animate-gentle-pulse" />
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-leaf text-white shadow-md">
          <Leaf className="h-7 w-7 animate-leaf-bounce" />
        </span>
      </div>
      <h2 className="text-xl font-bold text-forest">{title}</h2>
      {subtitle && (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-forest/70">
          {subtitle}
        </p>
      )}
      <div className="mt-5 flex items-center gap-1.5" aria-hidden="true">
        <span className="h-2 w-2 rounded-full bg-leaf/60 animate-bounce [animation-delay:-0.3s]" />
        <span className="h-2 w-2 rounded-full bg-leaf/80 animate-bounce [animation-delay:-0.15s]" />
        <span className="h-2 w-2 rounded-full bg-leaf animate-bounce" />
      </div>
    </div>
  );
}
