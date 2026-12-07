"use client";

import { useActions, useBoundProp } from "@json-render/react";
import { clsx } from "clsx";
import { ArrowUpRight, CornerDownRight, Filter } from "lucide-react";
import { formatValue, type ValueFormat } from "@/lib/format";
import { Badge } from "./primitives";

type Row = Record<string, string | number | null>;

export function CompanyHeader(props: {
  companyId: string;
  name: string;
  code: string;
  market: string;
  industry: string;
  role?: string;
  feature?: string;
  stockPrice?: number | null;
  marketCap?: number | null;
  per?: number | null;
  pbr?: number | null;
  color?: string;
}) {
  const { execute } = useActions();
  const stats: [string, string][] = [
    ["株価", formatValue(props.stockPrice, "yen")],
    ["時価総額", formatValue(props.marketCap, "million")],
    ["PER", formatValue(props.per, "times")],
    ["PBR", formatValue(props.pbr, "times")],
  ];
  return (
    <div className="genui-in overflow-hidden rounded-xl border border-line bg-surface">
      <div className="h-1" style={{ background: props.color ?? "var(--accent)" }} />
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
              <span className="num rounded bg-surface-2 px-1.5 py-0.5 font-medium text-ink-2">
                {props.code}
              </span>
              <span>{props.market}</span>
              <span>·</span>
              <span>{props.industry}</span>
              {props.role && <Badge label={props.role} tone="info" />}
            </div>
            <p className="mt-1 text-lg font-bold tracking-tight">{props.name}</p>
          </div>
          <button
            type="button"
            onClick={() =>
              execute({ action: "openCompany", params: { companyId: props.companyId } })
            }
            className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs text-ink-2 hover:bg-surface-2"
          >
            企業ページ
            <ArrowUpRight className="size-3.5" />
          </button>
        </div>
        {props.feature && (
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            <span className="mr-1 font-semibold text-ink">【特色】</span>
            {props.feature}
          </p>
        )}
        <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line @md:grid-cols-4">
          {stats.map(([k, v]) => (
            <div key={k} className="bg-surface px-3 py-2">
              <dt className="text-[11px] text-ink-3">{k}</dt>
              <dd className="num text-sm font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

type Column = {
  key: string;
  label: string;
  format?: ValueFormat;
  align?: "left" | "right";
  highlight?: "max" | "min";
};

export function DataTable({
  columns,
  rows,
  caption,
  highlightLastRow,
}: {
  columns: Column[];
  rows: Row[];
  caption?: string;
  highlightLastRow?: boolean;
}) {
  const best = new Map<string, number>();
  for (const c of columns) {
    if (!c.highlight) continue;
    const nums = rows.map((r) => r[c.key]).filter((v): v is number => typeof v === "number");
    if (nums.length) best.set(c.key, c.highlight === "max" ? Math.max(...nums) : Math.min(...nums));
  }
  return (
    <div className="genui-in min-w-0">
      <div className="scrollbar-thin overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-surface-2 text-xs text-ink-3">
              {columns.map((c, i) => (
                <th
                  key={c.key}
                  className={clsx(
                    "whitespace-nowrap px-3 py-2 font-medium",
                    (c.align ?? (c.format ? "right" : "left")) === "right"
                      ? "text-right"
                      : "text-left",
                    i === 0 && "sticky left-0 bg-surface-2",
                  )}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr
                key={ri}
                className={clsx(
                  "border-t border-line",
                  highlightLastRow && ri === rows.length - 1 && "bg-accent-soft/60 font-semibold",
                )}
              >
                {columns.map((c, i) => {
                  const v = r[c.key];
                  const isBest = typeof v === "number" && best.get(c.key) === v;
                  const isNeg = typeof v === "number" && v < 0;
                  return (
                    <td
                      key={c.key}
                      className={clsx(
                        "whitespace-nowrap px-3 py-1.5",
                        (c.align ?? (c.format ? "right" : "left")) === "right"
                          ? "num text-right"
                          : "text-left",
                        i === 0 && "sticky left-0 bg-surface font-medium",
                        isNeg && "text-negative",
                        isBest && "font-bold text-positive",
                      )}
                    >
                      {typeof v === "number" ? formatValue(v, c.format) : (v ?? "—")}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption && <p className="mt-1.5 text-[11px] text-ink-3">{caption}</p>}
    </div>
  );
}

export function SegmentedControl({
  options,
  value,
  bindings,
}: {
  options: { value: string; label: string }[];
  value: string | null;
  bindings?: Record<string, string>;
}) {
  const [current, setCurrent] = useBoundProp<string | null>(value, bindings?.value);
  return (
    <div
      role="tablist"
      className="genui-in inline-flex max-w-full flex-wrap gap-1 self-start rounded-lg bg-surface-2 p-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={current === o.value}
          onClick={() => setCurrent(o.value)}
          className={clsx(
            "rounded-md px-3 py-1 text-xs font-medium transition-colors",
            current === o.value ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({
  label,
  min,
  max,
  step = 1,
  value,
  format = "number",
  bindings,
}: {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number | null;
  format?: ValueFormat;
  bindings?: Record<string, string>;
}) {
  const [current, setCurrent] = useBoundProp<number | null>(value, bindings?.value);
  return (
    <label className="genui-in block">
      <span className="flex items-baseline justify-between text-sm">
        <span className="text-ink-2">{label}</span>
        <span className="num font-semibold">{formatValue(current ?? min, format)} 以上</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={current ?? min}
        onChange={(e) => setCurrent(Number(e.target.value))}
        className="mt-1 w-full accent-[var(--accent)]"
      />
    </label>
  );
}

export function ScreeningTable({
  rows,
  columns,
  minValues,
}: {
  rows: Row[];
  columns: { key: string; label: string; format?: ValueFormat }[];
  minValues: Record<string, number> | null;
}) {
  const passes = (r: Row) =>
    Object.entries(minValues ?? {}).every(([k, min]) => {
      const v = r[k];
      return typeof v === "number" && v >= min;
    });
  const hit = rows.filter(passes).length;
  return (
    <div className="genui-in">
      <p className="mb-2 flex items-center gap-1.5 text-xs text-ink-3">
        <Filter className="size-3.5" />
        条件に合致: <span className="num font-semibold text-ink">{hit}</span> / {rows.length} 社
      </p>
      <div className="scrollbar-thin overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-2 text-xs text-ink-3">
              {columns.map((c, i) => (
                <th
                  key={c.key}
                  className={clsx(
                    "whitespace-nowrap px-3 py-2 font-medium",
                    i === 0 ? "text-left" : "text-right",
                  )}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => {
              const ok = passes(r);
              return (
                <tr
                  key={ri}
                  className={clsx(
                    "border-t border-line transition-opacity",
                    ok ? "bg-positive-soft/50" : "opacity-40",
                  )}
                >
                  {columns.map((c, i) => {
                    const v = r[c.key];
                    const min = minValues?.[c.key];
                    const fail = typeof v === "number" && min !== undefined && v < min;
                    return (
                      <td
                        key={c.key}
                        className={clsx(
                          "whitespace-nowrap px-3 py-1.5",
                          i === 0 ? "font-medium" : "num text-right",
                          fail && "text-negative line-through decoration-1",
                        )}
                      >
                        {typeof v === "number" ? formatValue(v, c.format) : (v ?? "—")}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FollowUps({ items }: { items: string[] }) {
  const { execute } = useActions();
  return (
    <div className="genui-in flex flex-col gap-1.5 pt-1">
      <p className="text-[11px] font-medium text-ink-3">次に聞いてみる</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => execute({ action: "ask", params: { prompt: q } })}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-2 transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent"
          >
            <CornerDownRight className="size-3" />
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
