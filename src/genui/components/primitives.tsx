"use client";

import { clsx } from "clsx";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
  TrendingDown,
  TrendingUp,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";
import { formatDelta, formatValue, type ValueFormat } from "@/lib/format";

export type Tone = "neutral" | "info" | "positive" | "warning" | "negative";

export const toneClass: Record<Tone, { text: string; soft: string; border: string }> = {
  neutral: { text: "text-ink-2", soft: "bg-surface-2", border: "border-line" },
  info: { text: "text-info", soft: "bg-info-soft", border: "border-info/30" },
  positive: { text: "text-positive", soft: "bg-positive-soft", border: "border-positive/30" },
  warning: { text: "text-warning", soft: "bg-warning-soft", border: "border-warning/30" },
  negative: { text: "text-negative", soft: "bg-negative-soft", border: "border-negative/30" },
};

/** `**太字**` と `` `コード` `` だけをサポートする最小のインライン装飾 */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold text-ink">
              {p.slice(2, -2)}
            </strong>
          );
        }
        if (p.startsWith("`") && p.endsWith("`")) {
          return (
            <code key={i} className="rounded bg-surface-2 px-1 py-px font-mono text-[0.85em] text-ink">
              {p.slice(1, -1)}
            </code>
          );
        }
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

export function Stack({
  direction = "vertical",
  gap = "md",
  children,
}: {
  direction?: "vertical" | "horizontal";
  gap?: "sm" | "md" | "lg";
  children?: ReactNode;
}) {
  const g = { sm: "gap-2", md: "gap-3", lg: "gap-5" }[gap];
  return (
    <div
      className={clsx(
        "flex min-w-0",
        direction === "vertical" ? "flex-col" : "flex-row flex-wrap items-center",
        g,
      )}
    >
      {children}
    </div>
  );
}

const gridCols: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 @md:grid-cols-2",
  3: "grid-cols-1 @sm:grid-cols-2 @2xl:grid-cols-3",
  4: "grid-cols-2 @2xl:grid-cols-4",
};

export function Grid({ columns, children }: { columns: 2 | 3 | 4; children?: ReactNode }) {
  return <div className={clsx("grid gap-3", gridCols[columns])}>{children}</div>;
}

export function Card({
  title,
  subtitle,
  children,
}: {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <section className="genui-in min-w-0 rounded-xl border border-line bg-surface p-4 shadow-[0_1px_0_rgba(0,0,0,0.03)]">
      {(title || subtitle) && (
        <header className="mb-3">
          {title && <h3 className="text-sm font-semibold tracking-tight text-ink">{title}</h3>}
          {subtitle && <p className="mt-0.5 text-xs text-ink-3">{subtitle}</p>}
        </header>
      )}
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </section>
  );
}

export function Heading({ text, level = "h2" }: { text: string; level?: "h2" | "h3" }) {
  return level === "h2" ? (
    <h2 className="genui-in text-base font-bold tracking-tight text-ink">{text}</h2>
  ) : (
    <h3 className="genui-in text-sm font-semibold text-ink">{text}</h3>
  );
}

export function Text({ text, tone = "default" }: { text: string; tone?: "default" | "muted" }) {
  return (
    <p
      className={clsx(
        "genui-in text-sm leading-relaxed",
        tone === "muted" ? "text-ink-3" : "text-ink-2",
      )}
    >
      <RichText text={text} />
    </p>
  );
}

export function Badge({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  const t = toneClass[tone];
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        t.soft,
        t.text,
        t.border,
      )}
    >
      {label}
    </span>
  );
}

const calloutIcon: Record<Tone, typeof Info> = {
  neutral: Lightbulb,
  info: Info,
  positive: CheckCircle2,
  warning: AlertTriangle,
  negative: XCircle,
};

export function Callout({ tone, title, body }: { tone: Tone; title: string; body: string }) {
  const t = toneClass[tone];
  const Icon = calloutIcon[tone];
  return (
    <div className={clsx("genui-in flex gap-3 rounded-lg border p-3", t.soft, t.border)}>
      <Icon className={clsx("mt-0.5 size-4 shrink-0", t.text)} aria-hidden />
      <div className="min-w-0">
        <p className={clsx("text-sm font-semibold", t.text)}>{title}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-ink-2">
          <RichText text={body} />
        </p>
      </div>
    </div>
  );
}

export function SourceNote({ text }: { text: string }) {
  return <p className="genui-in border-t border-line pt-2 text-[11px] text-ink-3">{text}</p>;
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const w = 80;
  const h = 24;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / span) * (h - 2) - 1}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="size-full overflow-visible"
      aria-hidden
    >
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function KpiCard({
  label,
  value,
  format = "number",
  delta,
  deltaUnit = "%",
  deltaLabel,
  trend,
  tone,
}: {
  label: string;
  value: number | null;
  format?: ValueFormat;
  delta?: number | null;
  deltaUnit?: "%" | "pt" | "回" | "倍";
  deltaLabel?: string;
  trend?: number[];
  tone?: Tone;
}) {
  const dir = delta === null || delta === undefined ? 0 : Math.sign(delta);
  const autoTone: Tone = tone ?? (dir > 0 ? "positive" : dir < 0 ? "negative" : "neutral");
  const t = toneClass[autoTone];
  const Arrow = dir >= 0 ? TrendingUp : TrendingDown;
  return (
    <div className="genui-in min-w-0 rounded-xl border border-line bg-surface p-3">
      <p className="truncate text-xs text-ink-3">{label}</p>
      <div className="mt-1 flex items-end justify-between gap-3">
        <p className="num shrink-0 text-xl font-semibold tracking-tight text-ink">
          {formatValue(value, format)}
        </p>
        {trend && (
          <div className="h-6 max-w-20 min-w-8 flex-1">
            <Sparkline
              values={trend}
              color={autoTone === "negative" ? "var(--negative)" : "var(--accent)"}
            />
          </div>
        )}
      </div>
      {delta !== undefined && (
        <p className={clsx("mt-1 flex items-center gap-1 text-xs", t.text)}>
          {delta !== null && <Arrow className="size-3.5" aria-hidden />}
          <span className="num">{formatDelta(delta, deltaUnit)}</span>
          {deltaLabel && <span className="text-ink-3">{deltaLabel}</span>}
        </p>
      )}
    </div>
  );
}

export function ProgressMeter({
  label,
  value,
  max,
  format = "percent",
  benchmark,
  benchmarkLabel,
  tone = "info",
}: {
  label: string;
  value: number;
  max: number;
  format?: ValueFormat;
  benchmark?: number;
  benchmarkLabel?: string;
  tone?: Tone;
}) {
  const ratio = Math.max(0, Math.min(1, value / max));
  const barColor = {
    neutral: "bg-ink-3",
    info: "bg-info",
    positive: "bg-positive",
    warning: "bg-warning",
    negative: "bg-negative",
  }[tone];
  return (
    <div className="genui-in">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-ink-2">{label}</span>
        <span className="num font-semibold">{formatValue(value, format)}</span>
      </div>
      <div className="relative mt-1.5 h-2 rounded-full bg-surface-2">
        <div className={clsx("h-2 rounded-full", barColor)} style={{ width: `${ratio * 100}%` }} />
        {benchmark !== undefined && (
          <div
            className="absolute -top-1 h-4 w-px bg-ink"
            style={{ left: `${Math.min(1, benchmark / max) * 100}%` }}
            title={benchmarkLabel}
          />
        )}
      </div>
      {benchmarkLabel && <p className="mt-1 text-[11px] text-ink-3">{benchmarkLabel}</p>}
    </div>
  );
}

export function RankingBars({
  items,
  format = "number",
}: {
  items: { label: string; value: number; sub?: string; color?: string }[];
  format?: ValueFormat;
}) {
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 1);
  return (
    <ol className="genui-in flex flex-col gap-2.5">
      {items.map((item, i) => (
        <li key={item.label} className="grid grid-cols-[1.5rem_1fr] items-center gap-x-2">
          <span className="num text-center text-sm font-semibold text-ink-3">{i + 1}</span>
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="truncate font-medium">{item.label}</span>
              <span className="num shrink-0 font-semibold">{formatValue(item.value, format)}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-surface-2">
              <div
                className="h-1.5 rounded-full"
                style={{
                  width: `${(Math.abs(item.value) / max) * 100}%`,
                  background: item.value < 0 ? "var(--negative)" : (item.color ?? "var(--accent)"),
                }}
              />
            </div>
            {item.sub && <p className="mt-0.5 text-[11px] text-ink-3">{item.sub}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Timeline({
  items,
}: {
  items: { period: string; title: string; description?: string; tone?: Tone }[];
}) {
  const dot: Record<Tone, string> = {
    neutral: "bg-ink-3",
    info: "bg-info",
    positive: "bg-positive",
    warning: "bg-warning",
    negative: "bg-negative",
  };
  return (
    <ol className="genui-in relative ml-1.5 border-l border-line">
      {items.map((it, i) => (
        <li key={`${it.period}-${i}`} className="relative pb-4 pl-4 last:pb-0">
          <span
            className={clsx(
              "absolute -left-[5px] top-1.5 size-2.5 rounded-full ring-2 ring-surface",
              dot[it.tone ?? "neutral"],
            )}
          />
          <p className="num text-[11px] text-ink-3">{it.period}</p>
          <p className="text-sm font-semibold">{it.title}</p>
          {it.description && <p className="text-xs leading-relaxed text-ink-2">{it.description}</p>}
        </li>
      ))}
    </ol>
  );
}
