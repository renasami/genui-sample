"use client";

import { clsx } from "clsx";

export const SPEEDS = [
  { value: 1, label: "1x" },
  { value: 3, label: "3x" },
  { value: 0, label: "即時" },
] as const;

/** モック応答の再生速度 */
export function SpeedToggle({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-ink-3">
      <span className="hidden md:inline">応答速度</span>
      <div className="inline-flex rounded-md bg-surface-2 p-0.5">
        {SPEEDS.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => onChange(s.value)}
            className={clsx(
              "rounded px-2 py-0.5",
              value === s.value ? "bg-surface font-medium text-ink shadow-sm" : "hover:text-ink",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
