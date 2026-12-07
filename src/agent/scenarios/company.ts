/**
 * 1社を深掘りするシナリオ群。
 * 対象企業は「質問文の社名 → 閲覧中の企業 → シナリオ既定」の順に決まる。
 */
import { formatMillionYen, formatValue } from "@/lib/format";
import {
  SOURCE,
  cagr,
  diff,
  dividendStreak,
  fyRange,
  latest,
  previous,
  timeSeries,
  trend,
  yoy,
} from "../data-tools";
import { SpecBuilder } from "../spec-builder";
import type { Scenario } from "./types";

const followUps = (b: SpecBuilder, items: string[]) => b.el("FollowUps", { items });
const source = (b: SpecBuilder) => b.el("SourceNote", { text: SOURCE });

export const overview: Scenario = {
  id: "overview",
  title: "企業の概要",
  category: "企業分析",
  samplePrompt: "ミナトクラウドってどんな会社？",
  uiHint: "企業ヘッダー + KPIカード + 業績見通し",
  keywords: [
    ["どんな会社", 5],
    ["概要", 4],
    ["教えて", 1],
    ["特色", 3],
    ["プロフィール", 3],
    ["とは", 2],
  ],
  defaultCompany: "minato",
  build: ({ company: c }) => {
    const l = latest(c);
    const b = new SpecBuilder();
    const root = b.el("Stack", { gap: "md" }, [
      b.el("CompanyHeader", {
        companyId: c.id,
        name: c.name,
        code: c.code,
        market: c.market,
        industry: c.industry,
        role: c.role,
        feature: c.feature,
        stockPrice: l.stockPrice,
        marketCap: l.marketCap,
        per: l.per,
        pbr: l.pbr,
        color: c.color,
      }),
      b.el("Grid", { columns: 4 }, [
        b.el("KpiCard", {
          label: `売上高（${l.fiscalYear}）`,
          value: l.revenue,
          format: "million",
          delta: yoy(c, "revenue"),
          deltaLabel: "前期比",
          trend: trend(c, "revenue"),
        }),
        b.el("KpiCard", {
          label: "営業利益",
          value: l.operatingIncome,
          format: "million",
          delta: yoy(c, "operatingIncome"),
          deltaLabel: "前期比",
          trend: trend(c, "operatingIncome"),
        }),
        b.el("KpiCard", {
          label: "ROE",
          value: l.roe,
          format: "percent",
          delta: diff(c, "roe"),
          deltaUnit: "pt", deltaLabel: "前期差",
          trend: trend(c, "roe"),
        }),
        b.el("KpiCard", {
          label: "自己資本比率",
          value: l.equityRatio,
          format: "percent",
          delta: diff(c, "equityRatio"),
          deltaUnit: "pt", deltaLabel: "前期差",
          tone: "neutral",
        }),
      ]),
      b.el("Card", { title: "業績見通し・注目材料" }, [
        b.el("Text", { text: c.outlook }),
        b.el("Text", { text: c.topics }),
        b.el("Stack", { direction: "horizontal", gap: "sm" }, [
          b.el("Badge", { label: `設立 ${c.founded}年`, tone: "neutral" }),
          b.el("Badge", { label: `上場 ${c.listed}`, tone: "neutral" }),
          b.el("Badge", { label: c.headquarters, tone: "neutral" }),
          b.el("Badge", { label: `従業員 ${l.employees.toLocaleString()}名`, tone: "neutral" }),
        ]),
      ]),
      b.el("Card", { title: "事業構成", subtitle: c.business }, [
        b.el("DonutChart", {
          data: c.segments.map((s) => ({ name: s.name, value: s.revenue })),
          format: "million",
          centerLabel: "売上高",
        }),
      ]),
      source(b),
      followUps(b, [
        `${c.shortName}の売上高と営業利益の推移は？`,
        `${c.shortName}の財務は健全？`,
        "競合と比較して",
      ]),
    ]);
    return {
      text: `**${c.name}**（${c.code}）は${c.feature.split("。")[0]}。直近の${l.fiscalYear}期は売上高${formatMillionYen(l.revenue)}、営業利益${formatMillionYen(l.operatingIncome)}（営業利益率${l.operatingMargin}%）でした。主要指標をまとめます。`,
      tools: [
        { name: "get_company_profile", label: `企業プロフィールを取得: ${c.shortName}` },
        { name: "get_financials", label: `財務データを取得: ${fyRange(c)}` },
      ],
      spec: b.build(root),
    };
  },
};

export const revenueTrend: Scenario = {
  id: "revenue-trend",
  title: "売上・利益の10年推移",
  category: "企業分析",
  samplePrompt: "ミナトクラウドの売上高と営業利益の10年推移を見せて",
  uiHint: "複合グラフ（棒+利益率）+ 10期の業績表",
  keywords: [
    ["推移", 3],
    ["売上", 3],
    ["業績", 3],
    ["営業利益", 2],
    ["10年", 3],
    ["長期", 2],
  ],
  defaultCompany: "minato",
  build: ({ company: c }) => {
    const first = c.annuals[0];
    const l = latest(c);
    const g = cagr(first.revenue, l.revenue, 9);
    const b = new SpecBuilder();
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Card", { title: `${c.shortName}の業績推移`, subtitle: `${fyRange(c)}・連結` }, [
        b.el("ComboChart", {
          data: timeSeries(c, ["revenue", "operatingIncome", "operatingMargin"]),
          xKey: "fiscalYear",
          bars: [
            { key: "revenue", label: "売上高", color: c.color },
            { key: "operatingIncome", label: "営業利益", color: "#94a3b8" },
          ],
          lines: [{ key: "operatingMargin", label: "営業利益率", color: "#ea580c" }],
          barFormat: "million",
          lineFormat: "percent",
        }),
      ]),
      b.el("Grid", { columns: 3 }, [
        b.el("KpiCard", {
          label: "売上高 年平均成長率（9年）",
          value: g,
          format: "percent",
          tone: "positive",
        }),
        b.el("KpiCard", {
          label: "売上高 倍率",
          value: Math.round((l.revenue / first.revenue) * 10) / 10,
          format: "times",
          tone: "neutral",
        }),
        b.el("KpiCard", {
          label: "最高営業利益率",
          value: Math.max(...c.annuals.map((a) => a.operatingMargin)),
          format: "percent",
          tone: "neutral",
        }),
      ]),
      b.el("DataTable", {
        columns: [
          { key: "fiscalYear", label: "決算期" },
          { key: "revenue", label: "売上高", format: "million", highlight: "max" },
          { key: "operatingIncome", label: "営業利益", format: "million", highlight: "max" },
          { key: "ordinaryIncome", label: "経常利益", format: "million" },
          { key: "netIncome", label: "純利益", format: "million" },
          { key: "eps", label: "EPS", format: "yen" },
          { key: "revenueGrowth", label: "増収率", format: "percent" },
        ],
        rows: [...timeSeries(c, [
          "revenue",
          "operatingIncome",
          "ordinaryIncome",
          "netIncome",
          "eps",
          "revenueGrowth",
        ]),
        {
          fiscalYear: `${c.forecast.fiscalYear}予`,
          revenue: c.forecast.revenue,
          operatingIncome: c.forecast.operatingIncome,
          ordinaryIncome: null,
          netIncome: c.forecast.netIncome,
          eps: null,
          revenueGrowth: Math.round((c.forecast.revenue / l.revenue - 1) * 1000) / 10,
        }],
        highlightLastRow: true,
        caption: "最終行は会社予想。最大値を緑で強調。",
      }),
      source(b),
      followUps(b, [`${c.shortName}のキャッシュフローは？`, "3社の営業利益率を比較して"]),
    ]);
    return {
      text: `${c.shortName}の売上高は${first.fiscalYear}期の${formatMillionYen(first.revenue)}から${l.fiscalYear}期には${formatMillionYen(l.revenue)}へ、年平均**${g}%**で成長しています。営業利益率の推移と合わせてご覧ください。`,
      tools: [{ name: "get_financials", label: `財務データを取得: ${c.shortName} ${fyRange(c)}` }],
      spec: b.build(root),
    };
  },
};

export const financialHealth: Scenario = {
  id: "financial-health",
  title: "財務健全性チェック",
  category: "企業分析",
  samplePrompt: "ハルカHRの財務は健全？倒産リスクはない？",
  uiHint: "メーター（目安ライン付き）+ ネットキャッシュ + 判定コメント",
  keywords: [
    ["健全", 5],
    ["安全性", 4],
    ["倒産", 4],
    ["財務", 2],
    ["自己資本比率", 4],
    ["借金", 3],
    ["有利子負債", 4],
  ],
  defaultCompany: "haruka",
  build: ({ company: c }) => {
    const l = latest(c);
    const netCash = l.cash - l.interestBearingDebt;
    const de = Math.round((l.interestBearingDebt / l.equity) * 100) / 100;
    const b = new SpecBuilder();
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Grid", { columns: 3 }, [
        b.el("KpiCard", {
          label: "ネットキャッシュ",
          value: netCash,
          format: "million",
          tone: netCash > 0 ? "positive" : "negative",
        }),
        b.el("KpiCard", {
          label: "現金同等物",
          value: l.cash,
          format: "million",
          trend: trend(c, "cash"),
          tone: "neutral",
        }),
        b.el("KpiCard", {
          label: "有利子負債",
          value: l.interestBearingDebt,
          format: "million",
          trend: trend(c, "interestBearingDebt"),
          tone: "neutral",
        }),
      ]),
      b.el("Card", { title: "安全性の指標", subtitle: `${l.fiscalYear}期末` }, [
        b.el("ProgressMeter", {
          label: "自己資本比率",
          value: l.equityRatio,
          max: 100,
          benchmark: 40,
          benchmarkLabel: "目安: 40%以上で安定的とされる",
          tone: l.equityRatio >= 40 ? "positive" : "warning",
        }),
        b.el("ProgressMeter", {
          label: "D/Eレシオ（有利子負債÷自己資本）",
          value: de,
          max: 2,
          format: "times",
          benchmark: 1,
          benchmarkLabel: "目安: 1倍以下",
          tone: de <= 1 ? "positive" : "warning",
        }),
        b.el("ProgressMeter", {
          label: "営業CFマージン",
          value: Math.round((l.operatingCF / l.revenue) * 1000) / 10,
          max: 40,
          benchmark: 10,
          benchmarkLabel: "目安: 10%以上",
          tone: "info",
        }),
      ]),
      b.el("Callout", {
        tone: netCash > 0 && l.equityRatio >= 40 ? "positive" : "warning",
        title: netCash > 0 && l.equityRatio >= 40 ? "財務は健全な水準" : "注意が必要",
        body: `自己資本比率は**${l.equityRatio}%**、有利子負債を上回る現金を保有（ネットキャッシュ${formatMillionYen(netCash)}）。営業CFは${l.operatingCF > 0 ? "黒字で" : "赤字で"}、${l.freeCF > 0 ? "フリーCFもプラス" : "フリーCFはマイナス"}です。`,
      }),
      b.el("Card", { title: "自己資本比率の推移" }, [
        b.el("LineChart", {
          data: timeSeries(c, ["equityRatio"]),
          xKey: "fiscalYear",
          series: [{ key: "equityRatio", label: "自己資本比率", color: c.color }],
          format: "percent",
          referenceY: 40,
          height: 200,
        }),
      ]),
      source(b),
      followUps(b, [`${c.shortName}のキャッシュフローは？`, "3社を総合評価して"]),
    ]);
    return {
      text: `${c.shortName}の安全性を、自己資本比率・有利子負債・手元資金の3点から確認しました。結論から言うと、**${netCash > 0 && l.equityRatio >= 40 ? "短期的な資金繰りの懸念は小さい" : "いくつか注意点があります"}**と判断できます。`,
      tools: [
        { name: "get_balance_sheet", label: `貸借対照表を取得: ${c.shortName}` },
        { name: "calc_ratios", label: "安全性指標を計算" },
      ],
      spec: b.build(root),
    };
  },
};

export const cashflow: Scenario = {
  id: "cashflow",
  title: "キャッシュフロー分析",
  category: "企業分析",
  samplePrompt: "ミナトクラウドのキャッシュフローの状況は？",
  uiHint: "CF3区分の棒 + 現金残高の折れ線 + FCF",
  keywords: [
    ["キャッシュフロー", 6],
    ["cf", 4],
    ["現金", 3],
    ["フリーキャッシュ", 5],
    ["fcf", 5],
    ["資金", 2],
  ],
  defaultCompany: "minato",
  build: ({ company: c }) => {
    const l = latest(c);
    const totalFcf5 = c.annuals.slice(-5).reduce((a, x) => a + x.freeCF, 0);
    const b = new SpecBuilder();
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Card", { title: "キャッシュフローと現金残高", subtitle: fyRange(c) }, [
        b.el("ComboChart", {
          data: timeSeries(c, ["operatingCF", "investingCF", "financingCF", "cash"]),
          xKey: "fiscalYear",
          bars: [
            { key: "operatingCF", label: "営業CF", color: "#16a34a" },
            { key: "investingCF", label: "投資CF", color: "#dc2626" },
            { key: "financingCF", label: "財務CF", color: "#94a3b8" },
          ],
          lines: [{ key: "cash", label: "現金残高", color: c.color }],
          barFormat: "million",
          lineFormat: "million",
        }),
      ]),
      b.el("Grid", { columns: 3 }, [
        b.el("KpiCard", {
          label: "営業CF",
          value: l.operatingCF,
          format: "million",
          delta: yoy(c, "operatingCF"),
          deltaLabel: "前期比",
        }),
        b.el("KpiCard", {
          label: "フリーCF",
          value: l.freeCF,
          format: "million",
          trend: trend(c, "freeCF"),
        }),
        b.el("KpiCard", {
          label: "直近5期のFCF累計",
          value: totalFcf5,
          format: "million",
          tone: totalFcf5 > 0 ? "positive" : "negative",
        }),
      ]),
      b.el("Card", { title: "フリーキャッシュフローの推移" }, [
        b.el("BarChart", {
          data: timeSeries(c, ["freeCF"]),
          xKey: "fiscalYear",
          series: [{ key: "freeCF", label: "フリーCF", color: c.color }],
          format: "million",
          height: 180,
        }),
      ]),
      b.el("Callout", {
        tone: "info",
        title: "読み解きのポイント",
        body: `営業CFで稼いだ資金を投資に回しつつ、**${l.fiscalYear}期のフリーCFは${formatMillionYen(l.freeCF)}**。財務CFが大きくプラスの期は増資・借入による資金調達を示します。`,
      }),
      source(b),
      followUps(b, [`${c.shortName}の財務は健全？`, `${c.shortName}の配当は？`]),
    ]);
    return {
      text: `${c.shortName}のキャッシュフローを3区分で整理しました。本業で稼ぐ力（営業CF）は${l.fiscalYear}期に${formatMillionYen(l.operatingCF)}まで拡大しています。`,
      tools: [{ name: "get_cashflow", label: `キャッシュフロー計算書を取得: ${c.shortName}` }],
      spec: b.build(root),
    };
  },
};

export const dividend: Scenario = {
  id: "dividend",
  title: "配当と株主還元",
  category: "企業分析",
  samplePrompt: "ソラリス会計の配当の推移と配当性向を教えて",
  uiHint: "1株配当（棒）+ 配当性向（線）+ 連続増配バッジ",
  keywords: [
    ["配当", 6],
    ["増配", 5],
    ["株主還元", 5],
    ["利回り", 4],
    ["配当性向", 6],
  ],
  defaultCompany: "solaris",
  build: ({ company: c }) => {
    const l = latest(c);
    const streak = dividendStreak(c);
    const yieldPct =
      l.stockPrice && l.dividendPerShare
        ? Math.round((l.dividendPerShare / l.stockPrice) * 1000) / 10
        : 0;
    const b = new SpecBuilder();
    const noDividend = c.annuals.every((a) => a.dividendPerShare === 0);
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Stack", { direction: "horizontal", gap: "sm" }, [
        streak > 0
          ? b.el("Badge", { label: `${streak}期連続増配`, tone: "positive" })
          : b.el("Badge", { label: noDividend ? "無配" : "増配記録なし", tone: "neutral" }),
        b.el("Badge", { label: `今期予想 ${c.forecast.dividendPerShare}円`, tone: "info" }),
      ]),
      b.el("Grid", { columns: 3 }, [
        b.el("KpiCard", {
          label: "1株配当",
          value: l.dividendPerShare,
          format: "yen",
          delta: yoy(c, "dividendPerShare"),
          deltaLabel: "前期比",
        }),
        b.el("KpiCard", { label: "配当性向", value: l.payoutRatio, format: "percent", tone: "neutral" }),
        b.el("KpiCard", { label: "配当利回り（期末株価）", value: yieldPct, format: "percent", tone: "neutral" }),
      ]),
      b.el("Card", { title: "1株配当と配当性向" }, [
        b.el("ComboChart", {
          data: timeSeries(c, ["dividendPerShare", "payoutRatio"]),
          xKey: "fiscalYear",
          bars: [{ key: "dividendPerShare", label: "1株配当", color: c.color }],
          lines: [{ key: "payoutRatio", label: "配当性向", color: "#0f172a" }],
          barFormat: "yen",
          lineFormat: "percent",
        }),
      ]),
      b.el("Callout", {
        tone: noDividend ? "neutral" : "positive",
        title: noDividend ? "現在は無配" : "還元方針",
        body: noDividend
          ? `${c.shortName}は成長投資を優先し無配を継続しています。${c.outlook}`
          : `${c.topics}`,
      }),
      source(b),
      followUps(b, ["バリュエーションは割高？", "3社を総合評価して"]),
    ]);
    return {
      text: noDividend
        ? `${c.shortName}はこれまで配当を実施していません。成長投資を優先するステージの企業です。`
        : `${c.shortName}の${l.fiscalYear}期の年間配当は**${l.dividendPerShare}円**、配当性向は${formatValue(l.payoutRatio, "percent")}です。${streak > 0 ? `${streak}期連続で増配しています。` : ""}`,
      tools: [
        { name: "get_dividends", label: `配当履歴を取得: ${c.shortName}` },
        { name: "get_stock_price", label: "期末株価を取得" },
      ],
      spec: b.build(root),
    };
  },
};

export const dupont: Scenario = {
  id: "dupont",
  title: "ROEのデュポン分解",
  category: "企業分析",
  samplePrompt: "ミナトクラウドのROEをデュポン分析で分解して",
  uiHint: "分解ツリー風の表 + 3要素の推移",
  keywords: [
    ["roe", 5],
    ["デュポン", 6],
    ["分解", 4],
    ["資本効率", 4],
  ],
  defaultCompany: "minato",
  build: ({ company: c }) => {
    const l = latest(c);
    const p = previous(c);
    const b = new SpecBuilder();
    const rows = c.annuals.slice(-5).map((a) => ({
      fiscalYear: a.fiscalYear,
      roe: a.roe,
      netMargin: a.netMargin,
      assetTurnover: a.assetTurnover,
      leverage: a.leverage,
    }));
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Grid", { columns: 4 }, [
        b.el("KpiCard", { label: "ROE", value: l.roe, format: "percent", delta: diff(c, "roe"), deltaUnit: "pt", deltaLabel: "前期差" }),
        b.el("KpiCard", { label: "① 売上高純利益率", value: l.netMargin, format: "percent", delta: diff(c, "netMargin"), deltaUnit: "pt", deltaLabel: "前期差" }),
        b.el("KpiCard", { label: "② 総資産回転率", value: l.assetTurnover, format: "times", delta: Math.round((l.assetTurnover - p.assetTurnover) * 100) / 100, deltaUnit: "回", deltaLabel: "前期差" }),
        b.el("KpiCard", { label: "③ 財務レバレッジ", value: l.leverage, format: "times", delta: Math.round((l.leverage - p.leverage) * 100) / 100, deltaUnit: "倍", deltaLabel: "前期差" }),
      ]),
      b.el("Text", {
        text: "**ROE ≒ ① 純利益率 × ② 総資産回転率 × ③ 財務レバレッジ**。どの要素がROEを動かしているかを確認できます（ROEは期中平均自己資本ベースのため概算）。",
        tone: "muted",
      }),
      b.el("DataTable", {
        columns: [
          { key: "fiscalYear", label: "決算期" },
          { key: "roe", label: "ROE", format: "percent", highlight: "max" },
          { key: "netMargin", label: "純利益率", format: "percent" },
          { key: "assetTurnover", label: "総資産回転率", format: "times" },
          { key: "leverage", label: "財務レバレッジ", format: "times" },
        ],
        rows,
        caption: "直近5期",
      }),
      b.el("Card", { title: "ROEと純利益率の推移" }, [
        b.el("LineChart", {
          data: timeSeries(c, ["roe", "netMargin"]),
          xKey: "fiscalYear",
          series: [
            { key: "roe", label: "ROE", color: c.color },
            { key: "netMargin", label: "純利益率", color: "#ea580c" },
          ],
          format: "percent",
          referenceY: 0,
        }),
      ]),
      b.el("Callout", {
        tone: "info",
        title: "ROE改善の主因",
        body: `直近のROE上昇は主に**純利益率の改善**によるもの。財務レバレッジは${l.leverage}倍と低く、借入に頼らない健全な資本構成です。`,
      }),
      source(b),
      followUps(b, ["3社のROEを比較できるチャートを作って", "バリュエーションは割高？"]),
    ]);
    return {
      text: `${c.shortName}の${l.fiscalYear}期ROEは**${l.roe}%**。デュポン分析で3つの要素に分解しました。`,
      tools: [
        { name: "get_financials", label: `財務データを取得: ${c.shortName}` },
        { name: "calc_dupont", label: "デュポン分解を計算" },
      ],
      spec: b.build(root),
    };
  },
};

export const latestResults: Scenario = {
  id: "latest-results",
  title: "直近決算のハイライト",
  category: "企業分析",
  samplePrompt: "ハルカHRの直近決算のハイライトと今期の会社予想は？",
  uiHint: "前期比KPI + 実績/予想の比較表 + 要点コール",
  keywords: [
    ["決算", 4],
    ["直近", 4],
    ["ハイライト", 5],
    ["会社予想", 5],
    ["今期", 4],
    ["予想", 3],
    ["最新", 3],
  ],
  defaultCompany: "haruka",
  build: ({ company: c }) => {
    const l = latest(c);
    const f = c.forecast;
    const growth = (a: number, b: number) => (b > 0 ? Math.round((a / b - 1) * 1000) / 10 : null);
    const b = new SpecBuilder();
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Heading", { text: `${c.shortName} ${l.fiscalYear}期 決算ハイライト` }),
      b.el("Grid", { columns: 4 }, [
        b.el("KpiCard", { label: "売上高", value: l.revenue, format: "million", delta: yoy(c, "revenue"), deltaLabel: "前期比" }),
        b.el("KpiCard", { label: "営業利益", value: l.operatingIncome, format: "million", delta: yoy(c, "operatingIncome"), deltaLabel: "前期比" }),
        b.el("KpiCard", { label: "純利益", value: l.netIncome, format: "million", delta: yoy(c, "netIncome"), deltaLabel: "前期比" }),
        b.el("KpiCard", { label: "EPS", value: l.eps, format: "yen", delta: yoy(c, "eps"), deltaLabel: "前期比" }),
      ]),
      b.el("Card", { title: "実績と会社予想", subtitle: `${l.fiscalYear}期実績 → ${f.fiscalYear}期予想` }, [
        b.el("DataTable", {
          columns: [
            { key: "item", label: "項目" },
            { key: "prev", label: `${previous(c).fiscalYear}実績`, format: "million" },
            { key: "cur", label: `${l.fiscalYear}実績`, format: "million" },
            { key: "fc", label: `${f.fiscalYear}予想`, format: "million" },
            { key: "g", label: "予想増減率", format: "percent" },
          ],
          rows: [
            { item: "売上高", prev: previous(c).revenue, cur: l.revenue, fc: f.revenue, g: growth(f.revenue, l.revenue) },
            { item: "営業利益", prev: previous(c).operatingIncome, cur: l.operatingIncome, fc: f.operatingIncome, g: growth(f.operatingIncome, l.operatingIncome) },
            { item: "純利益", prev: previous(c).netIncome, cur: l.netIncome, fc: f.netIncome, g: growth(f.netIncome, l.netIncome) },
          ],
        }),
      ]),
      b.el("Callout", { tone: "positive", title: "見通し", body: c.outlook }),
      b.el("Callout", { tone: "info", title: "注目材料", body: c.topics }),
      source(b),
      followUps(b, [`${c.shortName}の赤字から黒字化までの経緯は？`, "3社で売上成長率が高いのは？"]),
    ]);
    return {
      text: `${c.shortName}の${l.fiscalYear}期は売上高${formatMillionYen(l.revenue)}（前期比${formatValue(yoy(c, "revenue"), "percent")}増）、営業利益${formatMillionYen(l.operatingIncome)}でした。会社は${f.fiscalYear}期に営業利益${formatMillionYen(f.operatingIncome)}を見込んでいます。`,
      tools: [
        { name: "get_earnings", label: `決算短信を取得: ${c.shortName} ${l.fiscalYear}` },
        { name: "get_guidance", label: `会社予想を取得: ${f.fiscalYear}` },
      ],
      spec: b.build(root),
    };
  },
};

export const segments: Scenario = {
  id: "segments",
  title: "セグメント構成",
  category: "企業分析",
  samplePrompt: "ソラリス会計の事業セグメント別の売上と利益は？",
  uiHint: "ドーナツ（売上構成）+ 横棒（セグメント利益）+ 利益率表",
  keywords: [
    ["セグメント", 6],
    ["事業別", 5],
    ["構成", 3],
    ["内訳", 4],
    ["稼ぎ頭", 4],
  ],
  defaultCompany: "solaris",
  build: ({ company: c }) => {
    const l = latest(c);
    const top = [...c.segments].sort((a, b) => b.operatingIncome - a.operatingIncome)[0];
    const b = new SpecBuilder();
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Card", { title: "売上構成", subtitle: `${l.fiscalYear}期` }, [
        b.el("DonutChart", {
          data: c.segments.map((s) => ({ name: s.name, value: s.revenue })),
          format: "million",
          centerLabel: "売上高",
        }),
      ]),
      b.el("Card", { title: "セグメント別 営業利益" }, [
        b.el("BarChart", {
          data: c.segments.map((s) => ({ name: s.name, operatingIncome: s.operatingIncome })),
          xKey: "name",
          series: [{ key: "operatingIncome", label: "営業利益", color: c.color }],
          format: "million",
          horizontal: true,
          height: 60 + c.segments.length * 44,
        }),
      ]),
      b.el("DataTable", {
        columns: [
          { key: "name", label: "セグメント" },
          { key: "revenue", label: "売上高", format: "million" },
          { key: "share", label: "構成比", format: "percent" },
          { key: "operatingIncome", label: "営業利益", format: "million" },
          { key: "margin", label: "利益率", format: "percent", highlight: "max" },
        ],
        rows: c.segments.map((s) => ({
          name: s.name,
          revenue: s.revenue,
          share: Math.round((s.revenue / l.revenue) * 1000) / 10,
          operatingIncome: s.operatingIncome,
          margin: Math.round((s.operatingIncome / s.revenue) * 1000) / 10,
        })),
      }),
      b.el("Callout", {
        tone: "info",
        title: `稼ぎ頭は「${top.name}」`,
        body: `営業利益の${Math.round((top.operatingIncome / l.operatingIncome) * 100)}%を${top.name}が占めます。${c.business}`,
      }),
      source(b),
      followUps(b, [`${c.shortName}の直近決算のハイライトは？`, "競合と比較して"]),
    ]);
    return {
      text: `${c.shortName}のセグメント別の売上と営業利益を整理しました。`,
      tools: [{ name: "get_segments", label: `セグメント情報を取得: ${c.shortName} ${l.fiscalYear}` }],
      spec: b.build(root),
    };
  },
};

export const turningPoints: Scenario = {
  id: "turning-points",
  title: "業績の転換点",
  category: "企業分析",
  samplePrompt: "ハルカHRの赤字から黒字化までの経緯を教えて",
  uiHint: "タイムライン + 赤字/黒字の色分け棒グラフ",
  keywords: [
    ["赤字", 5],
    ["黒字", 5],
    ["経緯", 4],
    ["転換", 4],
    ["歴史", 3],
    ["沿革", 4],
    ["出来事", 3],
    ["減益", 3],
  ],
  defaultCompany: "haruka",
  build: ({ company: c }) => {
    const firstProfit = c.annuals.find((a) => a.operatingIncome > 0);
    const lossYears = c.annuals.filter((a) => a.operatingIncome < 0).length;
    const b = new SpecBuilder();
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Grid", { columns: 3 }, [
        b.el("KpiCard", { label: "営業赤字だった期数", value: lossYears, format: "count", tone: lossYears ? "warning" : "positive" }),
        b.el("KpiCard", {
          label: `初の営業黒字（${firstProfit?.fiscalYear ?? "—"}期）`,
          value: firstProfit?.operatingIncome ?? null,
          format: "million",
          tone: "positive",
        }),
        b.el("KpiCard", { label: "直近の営業利益", value: latest(c).operatingIncome, format: "million", trend: trend(c, "operatingIncome") }),
      ]),
      b.el("Card", { title: "営業利益と純利益の推移", subtitle: "マイナスは赤字" }, [
        b.el("BarChart", {
          data: timeSeries(c, ["operatingIncome", "netIncome"]),
          xKey: "fiscalYear",
          series: [
            { key: "operatingIncome", label: "営業利益", color: c.color },
            { key: "netIncome", label: "純利益", color: "#94a3b8" },
          ],
          format: "million",
        }),
      ]),
      b.el("Card", { title: "主な出来事" }, [
        b.el("Timeline", {
          items: c.events.map((e) => ({
            period: e.fiscalYear,
            title: e.title,
            description: e.description,
            tone: e.tone === "neutral" ? "info" : e.tone,
          })),
        }),
      ]),
      source(b),
      followUps(b, [`${c.shortName}の財務は健全？`, "3社の営業利益率を比較して"]),
    ]);
    return {
      text: firstProfit
        ? `${c.shortName}は${fyRange(c)}のうち**${lossYears}期が営業赤字**で、${firstProfit.fiscalYear}期に営業黒字へ転換しました。主な出来事と合わせて振り返ります。`
        : `${c.shortName}の業績の転換点をまとめました。`,
      tools: [
        { name: "get_financials", label: `財務データを取得: ${c.shortName}` },
        { name: "get_corporate_events", label: "適時開示・沿革を検索" },
      ],
      spec: b.build(root),
    };
  },
};
