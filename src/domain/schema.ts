import { z } from "zod";

/**
 * 企業データのスキーマ。
 * 金額の単位はすべて「百万円」、株数は「千株」、1株あたりの値は「円」。
 */

export const CompanyIdSchema = z.enum(["minato", "solaris", "haruka"]);
export type CompanyId = z.infer<typeof CompanyIdSchema>;

/** 年次の生データ（決算短信・有報から取得する想定の値） */
export const AnnualRawSchema = z.object({
  fiscalYear: z.string().regex(/^\d{4}\/\d{2}$/), // 例: "2026/03"
  revenue: z.number(),
  operatingIncome: z.number(),
  ordinaryIncome: z.number(),
  netIncome: z.number(),
  totalAssets: z.number(),
  equity: z.number(),
  interestBearingDebt: z.number(),
  operatingCF: z.number(),
  investingCF: z.number(),
  financingCF: z.number(),
  sharesOutstanding: z.number(), // 千株
  dividendPerShare: z.number(), // 円
  employees: z.number(),
  stockPrice: z.number().nullable(), // 期末株価（円）。未上場期は null
});
export type AnnualRaw = z.infer<typeof AnnualRawSchema>;

/** 生データから計算した指標を含む年次データ */
export const AnnualMetricsSchema = AnnualRawSchema.extend({
  cash: z.number(),
  freeCF: z.number(),
  operatingMargin: z.number(), // %
  netMargin: z.number(), // %
  equityRatio: z.number(), // %
  roe: z.number().nullable(), // %
  roa: z.number(), // %
  eps: z.number(), // 円
  bps: z.number(), // 円
  payoutRatio: z.number().nullable(), // %
  revenueGrowth: z.number().nullable(), // % 前期比
  operatingIncomeGrowth: z.number().nullable(), // % 前期比
  marketCap: z.number().nullable(), // 百万円
  per: z.number().nullable(), // 倍
  pbr: z.number().nullable(), // 倍
  assetTurnover: z.number(), // 回
  leverage: z.number(), // 倍（総資産/自己資本）
  revenuePerEmployee: z.number(), // 百万円
});
export type AnnualMetrics = z.infer<typeof AnnualMetricsSchema>;

export const SegmentSchema = z.object({
  name: z.string(),
  revenue: z.number(),
  operatingIncome: z.number(),
});

export const ForecastSchema = z.object({
  fiscalYear: z.string(),
  revenue: z.number(),
  operatingIncome: z.number(),
  netIncome: z.number(),
  dividendPerShare: z.number(),
});

export const EventSchema = z.object({
  fiscalYear: z.string(),
  title: z.string(),
  description: z.string(),
  tone: z.enum(["positive", "negative", "neutral"]),
});

export const CompanyProfileSchema = z.object({
  id: CompanyIdSchema,
  code: z.string(),
  name: z.string(),
  shortName: z.string(),
  role: z.enum(["主対象", "競合", "類似ドメイン"]),
  industry: z.string(),
  market: z.string(),
  founded: z.number(),
  listed: z.string(),
  headquarters: z.string(),
  fiscalMonth: z.number(),
  feature: z.string(), // 特色
  business: z.string(), // 事業内容
  outlook: z.string(), // 業績見通しコメント
  topics: z.string(), // 注目材料
  shareholders: z.array(z.object({ name: z.string(), ratio: z.number() })),
  segments: z.array(SegmentSchema),
  forecast: ForecastSchema,
  events: z.array(EventSchema),
  color: z.string(),
});
export type CompanyProfile = z.infer<typeof CompanyProfileSchema>;

export const CompanyDataSchema = CompanyProfileSchema.extend({
  annuals: z.array(AnnualRawSchema).length(10),
});
export type CompanyData = z.infer<typeof CompanyDataSchema>;

export const CompanyWithMetricsSchema = CompanyProfileSchema.extend({
  annuals: z.array(AnnualMetricsSchema),
});
export type CompanyWithMetrics = z.infer<typeof CompanyWithMetricsSchema>;

/** 一覧表示用のサマリ */
export const CompanySummarySchema = z.object({
  id: CompanyIdSchema,
  code: z.string(),
  name: z.string(),
  shortName: z.string(),
  role: z.string(),
  industry: z.string(),
  market: z.string(),
  color: z.string(),
  latestFiscalYear: z.string(),
  revenue: z.number(),
  operatingIncome: z.number(),
  operatingMargin: z.number(),
  roe: z.number().nullable(),
  stockPrice: z.number().nullable(),
  marketCap: z.number().nullable(),
});
export type CompanySummary = z.infer<typeof CompanySummarySchema>;
