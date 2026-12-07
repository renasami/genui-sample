/**
 * モックエージェントが「ツール」として呼び出すデータ取得・整形関数。
 * 実際の LLM 連携時は、これらを function calling のツールとして公開する想定。
 */
import { COMPANIES, cagr, getCompany, latest, previous } from "@/domain/metrics";
import type { AnnualMetrics, CompanyId, CompanyWithMetrics } from "@/domain/schema";

export type NumericKey = {
  [K in keyof AnnualMetrics]: AnnualMetrics[K] extends number | null ? K : never;
}[keyof AnnualMetrics];

export { COMPANIES, cagr, getCompany, latest, previous };

const ALIASES: Record<CompanyId, string[]> = {
  minato: ["ミナト", "みなと", "minato", "f101", "港"],
  solaris: ["ソラリス", "そらりす", "solaris", "f102"],
  haruka: ["ハルカ", "はるか", "haruka", "f103"],
};

/** 質問文に含まれる企業を出現順に抽出する */
export function detectCompanies(message: string): CompanyId[] {
  const m = message.toLowerCase();
  const found = (Object.keys(ALIASES) as CompanyId[])
    .map((id) => ({
      id,
      pos: Math.min(
        ...ALIASES[id].map((a) => {
          const i = m.indexOf(a.toLowerCase());
          return i < 0 ? Infinity : i;
        }),
      ),
    }))
    .filter((x) => x.pos !== Infinity)
    .sort((a, b) => a.pos - b.pos)
    .map((x) => x.id);
  return found;
}

/** 1社の時系列を { fiscalYear, ...keys } の行に変換 */
export function timeSeries(c: CompanyWithMetrics, keys: NumericKey[]) {
  return c.annuals.map((a) => {
    const row: Record<string, string | number | null> = { fiscalYear: a.fiscalYear };
    for (const k of keys) row[k] = a[k];
    return row;
  });
}

/** 複数社の同一指標を { fiscalYear, minato, solaris, haruka } の行に変換 */
export function crossSeries(companies: CompanyWithMetrics[], key: NumericKey) {
  return companies[0].annuals.map((a, i) => {
    const row: Record<string, string | number | null> = { fiscalYear: a.fiscalYear };
    for (const c of companies) row[c.id] = c.annuals[i][key];
    return row;
  });
}

export const companySeries = (companies: CompanyWithMetrics[]) =>
  companies.map((c) => ({ key: c.id, label: c.shortName, color: c.color }));

export const trend = (c: CompanyWithMetrics, key: NumericKey, n = 10) =>
  c.annuals.slice(-n).map((a) => (a[key] as number | null) ?? 0);

/** 前期比（%）。前期が0以下なら null */
export function yoy(c: CompanyWithMetrics, key: NumericKey): number | null {
  const cur = latest(c)[key] as number | null;
  const prev = previous(c)[key] as number | null;
  if (cur === null || prev === null || prev <= 0) return null;
  return Math.round(((cur - prev) / prev) * 1000) / 10;
}

/** 前期差（ポイント） */
export function diff(c: CompanyWithMetrics, key: NumericKey): number | null {
  const cur = latest(c)[key] as number | null;
  const prev = previous(c)[key] as number | null;
  if (cur === null || prev === null) return null;
  return Math.round((cur - prev) * 10) / 10;
}

export const fyRange = (c: CompanyWithMetrics) =>
  `${c.annuals[0].fiscalYear}〜${latest(c).fiscalYear}`;

/** 連続増配年数 */
export function dividendStreak(c: CompanyWithMetrics): number {
  let n = 0;
  for (let i = c.annuals.length - 1; i > 0; i--) {
    if (c.annuals[i].dividendPerShare > c.annuals[i - 1].dividendPerShare) n++;
    else break;
  }
  return n;
}

/** 0〜100 に正規化したスコア（レーダーチャート用） */
export function score(value: number | null, min: number, max: number): number {
  if (value === null) return 0;
  return Math.round(Math.max(0, Math.min(1, (value - min) / (max - min))) * 100);
}

export const SOURCE = "出典: 各社決算資料をもとに作成（架空データ）。金額は百万円単位のデータを換算表示。";
