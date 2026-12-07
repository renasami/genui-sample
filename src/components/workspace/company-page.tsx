"use client";

import { Sparkles } from "lucide-react";
import type { CompanyId, CompanyWithMetrics } from "@/domain/schema";
import { ComboChart } from "@/genui/components/charts";
import { DataTable } from "@/genui/components/data";
import { useCompany } from "@/hooks/queries";
import { formatValue } from "@/lib/format";

function Section({
  title,
  children,
  onAsk,
}: {
  title: string;
  children: React.ReactNode;
  onAsk?: () => void;
}) {
  return (
    <section className="@container rounded-xl border border-line bg-surface p-4">
      <header className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {onAsk && (
          <button
            type="button"
            onClick={onAsk}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-accent hover:bg-accent-soft"
          >
            <Sparkles className="size-3" />
            AIに聞く
          </button>
        )}
      </header>
      {children}
    </section>
  );
}

function Header({ c }: { c: CompanyWithMetrics }) {
  const l = c.annuals[c.annuals.length - 1];
  const stats: [string, string][] = [
    ["株価", formatValue(l.stockPrice, "yen")],
    ["時価総額", formatValue(l.marketCap, "million")],
    ["PER", formatValue(l.per, "times")],
    ["PBR", formatValue(l.pbr, "times")],
    ["ROE", formatValue(l.roe, "percent")],
    ["自己資本比率", formatValue(l.equityRatio, "percent")],
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
        <span className="num rounded bg-surface-2 px-1.5 py-0.5 font-medium text-ink-2">{c.code}</span>
        <span>{c.market}</span>
        <span>·</span>
        <span>{c.industry}</span>
        <span>·</span>
        <span>{c.fiscalMonth}月決算</span>
      </div>
      <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
        <span className="size-3 rounded-full" style={{ background: c.color }} />
        {c.name}
      </h1>
      <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-6">
        {stats.map(([k, v]) => (
          <div key={k} className="bg-surface px-3 py-2">
            <dt className="text-[11px] text-ink-3">{k}</dt>
            <dd className="num text-sm font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * サイドバー型の左側に表示する「企業ページ」。
 * 会社情報誌の1社1ページのような構成で、各セクションから AI に質問できる。
 */
export function CompanyPage({
  companyId,
  onAsk,
}: {
  companyId: CompanyId;
  onAsk: (prompt: string, scenarioId?: string) => void;
}) {
  const { data: c, isLoading, error } = useCompany(companyId);
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 p-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-xl bg-surface-2" />
        ))}
      </div>
    );
  }
  if (error || !c) return <p className="p-6 text-sm text-negative">読み込みに失敗しました</p>;

  const annualRows: Record<string, string | number | null>[] = c.annuals.map((a) => ({
    fiscalYear: a.fiscalYear,
    revenue: a.revenue,
    operatingIncome: a.operatingIncome,
    ordinaryIncome: a.ordinaryIncome,
    netIncome: a.netIncome,
    eps: a.eps,
    dividendPerShare: a.dividendPerShare,
  }));
  annualRows.push({
    fiscalYear: `${c.forecast.fiscalYear}予`,
    revenue: c.forecast.revenue,
    operatingIncome: c.forecast.operatingIncome,
    ordinaryIncome: null,
    netIncome: c.forecast.netIncome,
    eps: null,
    dividendPerShare: c.forecast.dividendPerShare,
  });

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 p-4 md:p-6">
      <Header c={c} />

      <div className="grid gap-4 xl:grid-cols-2">
        <Section title="特色・事業" onAsk={() => onAsk("この会社の概要を教えて", "overview")}>
          <p className="text-sm leading-relaxed text-ink-2">
            <b className="text-ink">【特色】</b>
            {c.feature}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">{c.business}</p>
        </Section>
        <Section title="業績見通し・材料" onAsk={() => onAsk("直近決算のハイライトは？", "latest-results")}>
          <p className="text-sm leading-relaxed text-ink-2">{c.outlook}</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">{c.topics}</p>
        </Section>
      </div>

      <Section title="業績推移" onAsk={() => onAsk("売上高と営業利益の10年推移を見せて", "revenue-trend")}>
        <ComboChart
          data={c.annuals.map((a) => ({
            fiscalYear: a.fiscalYear,
            revenue: a.revenue,
            operatingIncome: a.operatingIncome,
            operatingMargin: a.operatingMargin,
          }))}
          xKey="fiscalYear"
          bars={[
            { key: "revenue", label: "売上高", color: c.color },
            { key: "operatingIncome", label: "営業利益", color: "#94a3b8" },
          ]}
          lines={[{ key: "operatingMargin", label: "営業利益率", color: "#ea580c" }]}
          height={220}
        />
      </Section>

      <Section title="業績（百万円）">
        <DataTable
          columns={[
            { key: "fiscalYear", label: "決算期" },
            { key: "revenue", label: "売上高", format: "number" },
            { key: "operatingIncome", label: "営業利益", format: "number" },
            { key: "ordinaryIncome", label: "経常利益", format: "number" },
            { key: "netIncome", label: "純利益", format: "number" },
            { key: "eps", label: "1株益(円)", format: "number" },
            { key: "dividendPerShare", label: "1株配(円)", format: "number" },
          ]}
          rows={annualRows}
          highlightLastRow
        />
      </Section>

      <div className="grid gap-4 xl:grid-cols-2">
        <Section title="財務（百万円）" onAsk={() => onAsk("財務は健全？", "financial-health")}>
          <DataTable
            columns={[
              { key: "fiscalYear", label: "決算期" },
              { key: "totalAssets", label: "総資産", format: "number" },
              { key: "equity", label: "自己資本", format: "number" },
              { key: "equityRatio", label: "自己資本比率", format: "percent" },
              { key: "interestBearingDebt", label: "有利子負債", format: "number" },
            ]}
            rows={c.annuals.slice(-5).map((a) => ({
              fiscalYear: a.fiscalYear,
              totalAssets: a.totalAssets,
              equity: a.equity,
              equityRatio: a.equityRatio,
              interestBearingDebt: a.interestBearingDebt,
            }))}
          />
        </Section>
        <Section title="キャッシュフロー（百万円）" onAsk={() => onAsk("キャッシュフローの状況は？", "cashflow")}>
          <DataTable
            columns={[
              { key: "fiscalYear", label: "決算期" },
              { key: "operatingCF", label: "営業CF", format: "number" },
              { key: "investingCF", label: "投資CF", format: "number" },
              { key: "financingCF", label: "財務CF", format: "number" },
              { key: "cash", label: "現金等", format: "number" },
            ]}
            rows={c.annuals.slice(-5).map((a) => ({
              fiscalYear: a.fiscalYear,
              operatingCF: a.operatingCF,
              investingCF: a.investingCF,
              financingCF: a.financingCF,
              cash: a.cash,
            }))}
          />
        </Section>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Section title="大株主">
          <ul className="flex flex-col gap-1.5 text-sm">
            {c.shareholders.map((s) => (
              <li key={s.name} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate">{s.name}</span>
                <span className="h-1.5 w-24 rounded-full bg-surface-2">
                  <span
                    className="block h-1.5 rounded-full bg-accent/70"
                    style={{ width: `${(s.ratio / 30) * 100}%` }}
                  />
                </span>
                <span className="num w-12 text-right text-ink-2">{s.ratio}%</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="会社概要">
          <dl className="grid grid-cols-[6rem_1fr] gap-y-1.5 text-sm">
            <dt className="text-ink-3">設立</dt>
            <dd>{c.founded}年</dd>
            <dt className="text-ink-3">上場</dt>
            <dd>{c.listed}</dd>
            <dt className="text-ink-3">本社</dt>
            <dd>{c.headquarters}</dd>
            <dt className="text-ink-3">従業員</dt>
            <dd className="num">{c.annuals[c.annuals.length - 1].employees.toLocaleString()}名</dd>
          </dl>
        </Section>
      </div>
      <p className="text-[11px] text-ink-3">掲載企業・数値はすべて架空です。</p>
    </div>
  );
}
