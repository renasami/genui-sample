"use client";

import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart as RRadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatAxis, formatValue, type ValueFormat } from "@/lib/format";
import { useGenUIMotion } from "@/genui/motion";

export const PALETTE = ["#1f3a8a", "#ea580c", "#16a34a", "#9333ea", "#0891b2", "#ca8a04"];

type Row = Record<string, string | number | null>;
type Series = { key: string; label: string; color?: string };

/** 描画アニメーション（線を引く・棒が伸びる）。要素がストリームで届いたときに一度だけ再生される */
const ANIM = {
  isAnimationActive: true,
  animationDuration: 1200,
  animationEasing: "ease-out" as const,
};
const NO_ANIM = { isAnimationActive: false } as const;

/** コンテキストに応じたアニメーション設定（静的表示ではアニメーションしない） */
function useAnim() {
  return useGenUIMotion() ? ANIM : NO_ANIM;
}

const colorOf = (s: Series, i: number) => s.color ?? PALETTE[i % PALETTE.length];

const axisProps = {
  tick: { fontSize: 11, fill: "var(--ink-3)" },
  tickLine: false,
  axisLine: { stroke: "var(--line)" },
} as const;

const tooltipStyle = {
  contentStyle: {
    borderRadius: 8,
    border: "1px solid var(--line)",
    fontSize: 12,
    boxShadow: "0 4px 16px rgba(0,0,0,0.06)",
  },
  labelStyle: { fontWeight: 600, color: "var(--ink)" },
};

const legendProps = {
  iconType: "circle" as const,
  iconSize: 8,
  wrapperStyle: { fontSize: 12, paddingTop: 4 },
};

/** 年度ラベル "2026/03" を軸では "26/3" に短縮 */
const shortFy = (v: unknown) => {
  const s = String(v);
  const m = s.match(/^20(\d{2})\/0?(\d{1,2})$/);
  return m ? `${m[1]}/${m[2]}` : s;
};

function Frame({ height, children }: { height: number; children: React.ReactElement }) {
  return (
    <div className="genui-in w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

export function LineChart({
  data,
  xKey,
  series,
  format = "number",
  height = 240,
  referenceY,
}: {
  data: Row[];
  xKey: string;
  series: Series[];
  format?: ValueFormat;
  height?: number;
  referenceY?: number;
}) {
  const anim = useAnim();
  return (
    <Frame height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey={xKey} {...axisProps} tickFormatter={shortFy} minTickGap={8} />
        <YAxis {...axisProps} width={48} tickFormatter={(v) => formatAxis(v, format)} />
        <Tooltip {...tooltipStyle} formatter={(v) => formatValue(Number(v), format)} />
        {series.length > 1 && <Legend {...legendProps} />}
        {referenceY !== undefined && (
          <ReferenceLine y={referenceY} stroke="var(--ink-3)" strokeDasharray="4 4" />
        )}
        {series.map((s, i) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={colorOf(s, i)}
            strokeWidth={2}
            dot={{ r: 2.5 }}
            activeDot={{ r: 4 }}
            connectNulls
            {...anim}
            animationBegin={i * 250}
          />
        ))}
      </ComposedChart>
    </Frame>
  );
}

export function BarChart({
  data,
  xKey,
  series,
  format = "number",
  stacked,
  horizontal,
  height = 240,
}: {
  data: Row[];
  xKey: string;
  series: Series[];
  format?: ValueFormat;
  stacked?: boolean;
  horizontal?: boolean;
  height?: number;
}) {
  const anim = useAnim();
  return (
    <Frame height={height}>
      <ComposedChart
        data={data}
        layout={horizontal ? "vertical" : "horizontal"}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <CartesianGrid
          stroke="var(--line)"
          strokeDasharray="3 3"
          vertical={!!horizontal}
          horizontal={!horizontal}
        />
        {horizontal ? (
          <>
            <XAxis type="number" {...axisProps} tickFormatter={(v) => formatAxis(v, format)} />
            <YAxis type="category" dataKey={xKey} {...axisProps} width={84} />
          </>
        ) : (
          <>
            <XAxis dataKey={xKey} {...axisProps} tickFormatter={shortFy} minTickGap={8} />
            <YAxis {...axisProps} width={48} tickFormatter={(v) => formatAxis(v, format)} />
          </>
        )}
        <Tooltip
          {...tooltipStyle}
          cursor={{ fill: "var(--surface-2)" }}
          formatter={(v) => formatValue(Number(v), format)}
        />
        {series.length > 1 && <Legend {...legendProps} />}
        <ReferenceLine {...(horizontal ? { x: 0 } : { y: 0 })} stroke="var(--ink-3)" />
        {series.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            fill={colorOf(s, i)}
            stackId={stacked ? "stack" : undefined}
            radius={stacked ? 0 : 3}
            maxBarSize={36}
            {...anim}
          />
        ))}
      </ComposedChart>
    </Frame>
  );
}

export function ComboChart({
  data,
  xKey,
  bars,
  lines,
  barFormat = "million",
  lineFormat = "percent",
  height = 260,
}: {
  data: Row[];
  xKey: string;
  bars: Series[];
  lines: Series[];
  barFormat?: ValueFormat;
  lineFormat?: ValueFormat;
  height?: number;
}) {
  const anim = useAnim();
  const lineKeys = new Set(lines.map((l) => l.key));
  return (
    <Frame height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey={xKey} {...axisProps} tickFormatter={shortFy} minTickGap={8} />
        <YAxis
          yAxisId="left"
          {...axisProps}
          width={48}
          tickFormatter={(v) => formatAxis(v, barFormat)}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          {...axisProps}
          width={40}
          tickFormatter={(v) => formatAxis(v, lineFormat)}
        />
        <Tooltip
          {...tooltipStyle}
          cursor={{ fill: "var(--surface-2)" }}
          formatter={(v, _n, item) =>
            formatValue(Number(v), lineKeys.has(String(item.dataKey)) ? lineFormat : barFormat)
          }
        />
        <Legend {...legendProps} />
        <ReferenceLine yAxisId="left" y={0} stroke="var(--ink-3)" />
        {bars.map((s, i) => (
          <Bar
            key={s.key}
            yAxisId="left"
            dataKey={s.key}
            name={s.label}
            fill={colorOf(s, i)}
            fillOpacity={0.85}
            radius={3}
            maxBarSize={32}
            {...anim}
          />
        ))}
        {lines.map((s, i) => (
          <Line
            key={s.key}
            yAxisId="right"
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={colorOf(s, i + bars.length)}
            strokeWidth={2}
            dot={{ r: 2.5 }}
            connectNulls
            {...anim}
            animationBegin={700}
          />
        ))}
      </ComposedChart>
    </Frame>
  );
}

export function DonutChart({
  data,
  format = "million",
  centerLabel,
}: {
  data: { name: string; value: number }[];
  format?: ValueFormat;
  centerLabel?: string;
}) {
  const anim = useAnim();
  const total = data.reduce((a, b) => a + b.value, 0);
  return (
    <div className="genui-in grid grid-cols-1 items-center gap-4 @md:grid-cols-[180px_1fr]">
      <div className="relative mx-auto size-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={56}
              outerRadius={84}
              paddingAngle={1.5}
              stroke="none"
              {...anim}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip {...tooltipStyle} formatter={(v) => formatValue(Number(v), format)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-ink-3">{centerLabel ?? "合計"}</span>
          <span className="num text-sm font-semibold">{formatValue(total, format)}</span>
        </div>
      </div>
      <ul className="flex flex-col gap-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-sm"
              style={{ background: PALETTE[i % PALETTE.length] }}
            />
            <span className="min-w-0 flex-1 truncate">{d.name}</span>
            <span className="num text-ink-3">{((d.value / total) * 100).toFixed(1)}%</span>
            <span className="num w-20 text-right">{formatValue(d.value, format)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RadarChart({
  data,
  series,
  max = 100,
}: {
  data: Row[];
  series: Series[];
  max?: number;
}) {
  const anim = useAnim();
  return (
    <Frame height={280}>
      <RRadarChart data={data} outerRadius="70%">
        <PolarGrid stroke="var(--line)" />
        <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11, fill: "var(--ink-2)" }} />
        <PolarRadiusAxis domain={[0, max]} tick={false} axisLine={false} />
        {series.map((s, i) => (
          <Radar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            stroke={colorOf(s, i)}
            fill={colorOf(s, i)}
            fillOpacity={0.12}
            strokeWidth={2}
            {...anim}
          />
        ))}
        <Legend {...legendProps} />
        <Tooltip {...tooltipStyle} />
      </RRadarChart>
    </Frame>
  );
}
