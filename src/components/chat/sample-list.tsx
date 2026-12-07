"use client";

import { clsx } from "clsx";
import { BarChart3, Bot, Building2, SlidersHorizontal } from "lucide-react";
import type { ScenarioCategory } from "@/agent/scenarios/types";
import type { ScenarioSummary } from "@/agent/client-schemas";
import { useScenarios } from "@/hooks/queries";

const CATEGORY_ICON: Record<ScenarioCategory, typeof Bot> = {
  企業分析: Building2,
  "比較・ランキング": BarChart3,
  インタラクティブ: SlidersHorizontal,
  エージェント: Bot,
};

const ORDER: ScenarioCategory[] = ["企業分析", "比較・ランキング", "インタラクティブ", "エージェント"];

export function groupScenarios(list: ScenarioSummary[]) {
  return ORDER.map((cat) => ({ category: cat, items: list.filter((s) => s.category === cat) })).filter(
    (g) => g.items.length > 0,
  );
}

/** サイドナビ用の縦リスト */
export function SampleList({
  onPick,
  disabled,
}: {
  onPick: (s: ScenarioSummary) => void;
  disabled?: boolean;
}) {
  const { data, isLoading } = useScenarios();
  if (isLoading) return <SampleSkeleton />;
  return (
    <nav className="flex flex-col gap-4">
      {groupScenarios(data ?? []).map(({ category, items }) => {
        const Icon = CATEGORY_ICON[category];
        return (
          <section key={category}>
            <h3 className="mb-1 flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
              <Icon className="size-3.5" />
              {category}
            </h3>
            <ul>
              {items.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onPick(s)}
                    title={s.samplePrompt}
                    className="group flex w-full items-baseline gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-50"
                  >
                    <span className="num w-4 shrink-0 text-[10px] text-ink-3">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="truncate">{s.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}

/** 空状態に表示するカード型のサンプル */
export function SampleCards({
  onPick,
  limit,
  columns = 2,
}: {
  onPick: (s: ScenarioSummary) => void;
  limit?: number;
  columns?: 1 | 2 | 3;
}) {
  const { data, isLoading } = useScenarios();
  if (isLoading) return <SampleSkeleton />;
  const list = (data ?? []).filter((s) => s.id !== "fallback").slice(0, limit);
  return (
    <div
      className={clsx(
        "grid gap-2",
        columns === 1 && "grid-cols-1",
        columns === 2 && "grid-cols-1 sm:grid-cols-2",
        columns === 3 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
      )}
    >
      {list.map((s) => {
        const Icon = CATEGORY_ICON[s.category];
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onPick(s)}
            className="group flex flex-col gap-1 rounded-xl border border-line bg-surface p-3 text-left transition-colors hover:border-accent/40 hover:bg-accent-soft/40"
          >
            <span className="flex items-center gap-1.5 text-[11px] text-ink-3">
              <Icon className="size-3.5" />
              {s.title}
            </span>
            <span className="text-sm font-medium text-ink">{s.samplePrompt}</span>
            <span className="text-[11px] text-ink-3">{s.uiHint}</span>
          </button>
        );
      })}
    </div>
  );
}

function SampleSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-8 animate-pulse rounded-md bg-surface-2" />
      ))}
    </div>
  );
}
