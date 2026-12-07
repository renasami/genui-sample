import { OPENING_CASH, RAW_COMPANIES } from "./data/companies";
import type {
  AnnualMetrics,
  AnnualRaw,
  CompanyData,
  CompanyId,
  CompanySummary,
  CompanyWithMetrics,
} from "./schema";

const round = (v: number, digits = 1) => {
  const p = 10 ** digits;
  return Math.round(v * p) / p;
};

const pct = (num: number, den: number) => (den === 0 ? 0 : round((num / den) * 100));

const growth = (cur: number, prev: number | undefined) => {
  if (prev === undefined || prev <= 0) return null; // 前期が赤字・ゼロの場合は算出しない
  return round(((cur - prev) / prev) * 100);
};

/** 生データから各種指標を計算する */
export function computeAnnuals(id: CompanyId, raws: AnnualRaw[]): AnnualMetrics[] {
  let cash = OPENING_CASH[id];
  return raws.map((r, i) => {
    const prev = raws[i - 1];
    cash = cash + r.operatingCF + r.investingCF + r.financingCF;
    const avgEquity = prev ? (prev.equity + r.equity) / 2 : r.equity;
    const eps = round((r.netIncome * 1000) / r.sharesOutstanding);
    const bps = round((r.equity * 1000) / r.sharesOutstanding);
    const marketCap =
      r.stockPrice === null ? null : Math.round((r.stockPrice * r.sharesOutstanding) / 1000);
    return {
      ...r,
      cash,
      freeCF: r.operatingCF + r.investingCF,
      operatingMargin: pct(r.operatingIncome, r.revenue),
      netMargin: pct(r.netIncome, r.revenue),
      equityRatio: pct(r.equity, r.totalAssets),
      roe: avgEquity > 0 ? pct(r.netIncome, avgEquity) : null,
      roa: pct(r.netIncome, r.totalAssets),
      eps,
      bps,
      payoutRatio: eps > 0 ? pct(r.dividendPerShare, eps) : null,
      revenueGrowth: growth(r.revenue, prev?.revenue),
      operatingIncomeGrowth: growth(r.operatingIncome, prev?.operatingIncome),
      marketCap,
      per: r.stockPrice !== null && eps > 0 ? round(r.stockPrice / eps) : null,
      pbr: r.stockPrice !== null && bps > 0 ? round(r.stockPrice / bps, 2) : null,
      assetTurnover: round(r.revenue / r.totalAssets, 2),
      leverage: round(r.totalAssets / r.equity, 2),
      revenuePerEmployee: round(r.revenue / r.employees),
    };
  });
}

function withMetrics(c: CompanyData): CompanyWithMetrics {
  return { ...c, annuals: computeAnnuals(c.id, c.annuals) };
}

export const COMPANIES: CompanyWithMetrics[] = RAW_COMPANIES.map(withMetrics);

export function getCompany(id: CompanyId): CompanyWithMetrics {
  const c = COMPANIES.find((x) => x.id === id);
  if (!c) throw new Error(`unknown company: ${id}`);
  return c;
}

export const latest = (c: CompanyWithMetrics) => c.annuals[c.annuals.length - 1];
export const previous = (c: CompanyWithMetrics) => c.annuals[c.annuals.length - 2];

/** 年平均成長率（%） */
export function cagr(from: number, to: number, years: number): number | null {
  if (from <= 0 || to <= 0) return null;
  return round(((to / from) ** (1 / years) - 1) * 100);
}

export function toSummary(c: CompanyWithMetrics): CompanySummary {
  const l = latest(c);
  return {
    id: c.id,
    code: c.code,
    name: c.name,
    shortName: c.shortName,
    role: c.role,
    industry: c.industry,
    market: c.market,
    color: c.color,
    latestFiscalYear: l.fiscalYear,
    revenue: l.revenue,
    operatingIncome: l.operatingIncome,
    operatingMargin: l.operatingMargin,
    roe: l.roe,
    stockPrice: l.stockPrice,
    marketCap: l.marketCap,
  };
}
