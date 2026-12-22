"use client";

import { Leaf, RotateCcw } from "lucide-react";

interface AppHeaderProps {
  showReset?: boolean;
  onReset?: () => void;
}

export function AppHeader({ showReset = false, onReset }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-forest/10 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-2.5 rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-leaf"
          aria-label="SecondChance Home"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-leaf text-white shadow-sm">
            <Leaf className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-lg font-extrabold tracking-tight text-forest">
              SecondChance
            </span>
            <span className="text-[11px] font-medium text-forest/60">
              Reuse · Recycle · Safe disposal
            </span>
          </span>
        </button>

        {showReset && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-forest/15 bg-white px-3.5 py-2 text-sm font-semibold text-forest transition hover:border-leaf/40 hover:bg-mint-soft active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4 text-leaf" />
            <span>New object</span>
          </button>
        )}
      </div>
    </header>
  );
}
